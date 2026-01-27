
import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';

export interface AuthResult {
    success: boolean;
    error?: string;
    user?: any;
    migrated?: boolean;
}

export const AuthService = {
    /**
     * Login securely with PIN Hashing (Lazy Migration)
     * 1. Check if user exists by Phone
     * 2. Check if PIN is Hashed or Plain
     * 3. Verify PIN
     * 4. If Plain & Correct -> Update to Hash (Migration)
     */
    async login(phone: string, inputPin: string): Promise<AuthResult> {
        try {
            // 1. Fetch User by Phone ONLY (Do not filter by PIN yet)
            const { data: user, error } = await supabase
                .from('users')
                .select('*')
                .eq('phone', phone)
                .maybeSingle();

            if (error || !user) {
                return { success: false, error: 'Nomor HP tidak ditemukan.' };
            }

            const dbPin = user.pin;
            let isValid = false;
            let needsMigration = false;

            // 2. Check logic: Is it likely a hash? (Bcrypt starts with $2a$, $2b$, or $2y$)
            const isHash = dbPin.startsWith('$2a$') || dbPin.startsWith('$2b$') || dbPin.startsWith('$2y$');

            if (isHash) {
                // Secure Compare
                isValid = await bcrypt.compare(inputPin, dbPin);
            } else {
                // Legacy Plain Text Compare
                if (dbPin === inputPin) {
                    isValid = true;
                    needsMigration = true;
                }
            }

            if (!isValid) {
                return { success: false, error: 'PIN salah.' };
            }

            // 3. Lazy Migration (Update to Hash if needed)
            if (needsMigration) {
                const salt = await bcrypt.genSalt(10);
                const hashedPin = await bcrypt.hash(inputPin, salt);

                await supabase
                    .from('users')
                    .update({ pin: hashedPin })
                    .eq('id', user.id);

                console.log(`[Auth] User ${user.phone} migrated to secure PIN.`);
            }

            return { success: true, user, migrated: needsMigration };

        } catch (err: any) {
            console.error("Auth Error:", err);
            return { success: false, error: 'Terjadi kesalahan sistem.' };
        }
    },

    async logout() {
        // Clear local storage logic if needed here, 
        // mainly handled in Context but good to have a placeholder.
    },

    async register(name: string, phone: string, pin: string): Promise<AuthResult> {
        try {
            // 1. Check existing
            const { data: existingUser } = await supabase
                .from('users')
                .select('id')
                .eq('phone', phone)
                .maybeSingle();

            if (existingUser) {
                return { success: false, error: 'Nomor HP sudah terdaftar!' };
            }

            // 2. HASH PIN (Secure by default)
            const salt = await bcrypt.genSalt(10);
            const hashedPin = await bcrypt.hash(pin, salt);

            // 3. Insert (Role: OWNER default as requested)
            const { error: insertError } = await supabase
                .from('users')
                .insert([{
                    name,
                    phone,
                    pin: hashedPin,
                    role: 'owner',
                    balance: 40000 // Free starter balance
                }]);

            if (insertError) throw insertError;

            return { success: true };

        } catch (err: any) {
            console.error("Register Error:", err);
            return { success: false, error: err.message || 'Gagal mendaftar' };
        }
    }
};
