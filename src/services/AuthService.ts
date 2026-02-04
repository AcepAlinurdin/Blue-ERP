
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


            }

            // 4. SELF-HEALING: Fix Missing Workshop ID
            // If DB migration failed to update this user, do it now.
            if (!user.workshop_id) {
                console.warn("[Auth] User missing workshop_id. Attempting auto-fix...");

                // Get default workshop
                const { data: workshop } = await supabase
                    .from('workshops')
                    .select('id')
                    .limit(1)
                    .maybeSingle();

                if (workshop) {
                    await supabase
                        .from('users')
                        .update({ workshop_id: workshop.id })
                        .eq('id', user.id);

                    // Update local user object
                    user.workshop_id = workshop.id;

                } else {
                    console.error("[Auth] Fatal: No workshops found to link user.");
                }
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

    async register(name: string, phone: string, pin: string, address: string): Promise<AuthResult> {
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

            // 3. Create NEW WORKSHOP (Main Branch)
            // Generate basic slug
            const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
            const randomSuffix = Math.floor(Math.random() * 10000);
            const workshopSlug = `${cleanName}-${randomSuffix}`;
            const workshopName = `Toko ${name}`;

            const { data: workshop, error: workshopError } = await supabase
                .from('workshops')
                .insert([{
                    name: workshopName,
                    address: address, // Save address
                    slug: workshopSlug,
                    footer_msg: 'Terimakasih telah berbelanja',
                    balance: 40000,
                    is_main_branch: true // Mark as Main Store
                }])
                .select()
                .single();

            if (workshopError) {
                console.error("Workshop Creation Error:", workshopError);
                throw new Error("Gagal membuat toko baru.");
            }

            // 4. Insert User linked to Workshop
            const { data: newUser, error: insertError } = await supabase
                .from('users')
                .insert([{
                    name,
                    phone,
                    pin: hashedPin,
                    role: 'owner',
                    workshop_id: workshop.id
                }])
                .select()
                .single();

            if (insertError) throw insertError;

            // 5. UPDATE Workshop with Owner ID
            await supabase
                .from('workshops')
                .update({ owner_id: newUser.id })
                .eq('id', workshop.id);

            return { success: true };

        } catch (err: any) {
            console.error("Register Error:", err);
            return { success: false, error: err.message || 'Gagal mendaftar' };
        }
    },
    async updatePin(userId: string, newPin: string): Promise<boolean> {
        try {
            const salt = await bcrypt.genSalt(10);
            const hashedPin = await bcrypt.hash(newPin, salt);

            const { error } = await supabase
                .from('users')
                .update({ pin: hashedPin })
                .eq('id', userId);

            if (error) throw error;
            return true;
        } catch (error) {
            console.error("Update PIN Error:", error);
            throw error;
        }
    }
};
