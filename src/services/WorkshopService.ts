import { supabase } from '@/lib/supabase';

export interface Workshop {
    id: string;
    name: string;
    address?: string;
    phone?: string;
    owner_id?: string;
    slug?: string;
    is_main_branch?: boolean; // New Flag
    is_active?: boolean; // Active Status
}

export const WorkshopService = {
    /**
     * Get all workshops owned by a user
     */
    async getMyWorkshops(userId: string): Promise<Workshop[]> {
        // 1. Get User Details (Role & Workshop ID)
        const { data: user } = await supabase
            .from('users')
            .select('role, workshop_id')
            .eq('id', userId)
            .single();

        if (!user) throw new Error("User not found");

        // 2. If Owner, fetch ALL owned workshops
        if (user.role === 'owner') {
            const { data, error } = await supabase
                .from('workshops')
                .select('*')
                .eq('owner_id', userId)
                .order('name', { ascending: true });

            if (error) throw error;
            return data || [];
        }

        // 3. If Branch Admin (or Staff), ONLY fetch their assigned workshop
        if (user.workshop_id) {
            const { data, error } = await supabase
                .from('workshops')
                .select('*')
                .eq('id', user.workshop_id);

            if (error) throw error;
            return data || [];
        }

        return [];
    },

    /**
     * Create a new branch (workshop)
     */
    async createBranch(ownerId: string, name: string, phone: string, address: string, managerPhone?: string, managerPin?: string) {
        // Generate Slug
        const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
        const randomSuffix = Math.floor(Math.random() * 10000);
        const slug = `${cleanName}-${randomSuffix}`;

        // 1. Create Workshop
        const { data: workshop, error } = await supabase
            .from('workshops')
            .insert([{
                name,
                phone,
                address,
                owner_id: ownerId,
                slug,
                balance: 40000 // Free starter balance for new Branch
            }])
            .select()
            .single();

        if (error) throw error;

        // 2. If Manager credentials provided, create Branch Admin User
        if (managerPhone && managerPin) {
            try {
                // Import bcrypt locally to avoid top-level issues if not needed elsewhere
                const bcrypt = await import('bcryptjs');
                const salt = await bcrypt.genSalt(10);
                const hashedPin = await bcrypt.hash(managerPin, salt);

                const { error: userError } = await supabase
                    .from('users')
                    .insert([{
                        name: `Admin ${name}`,
                        phone: managerPhone,
                        pin: hashedPin,
                        role: 'branch_admin', // Restricted Role
                        workshop_id: workshop.id
                    }]);

                if (userError) {
                    console.error("Failed to create branch admin:", userError);
                    // Don't throw here, as workshop is already created. just warn.
                }
            } catch (err) {
                console.error("Error creating branch admin:", err);
            }
        }

        return workshop;
    },

    /**
     * Switch user's active context to a different workshop
     */
    async switchBranch(userId: string, targetWorkshopId: string) {
        // 1. Verify ownership (optional but good security)
        // In a real app, we check if userId owns targetWorkshopId. 
        // For simple Custom RLS, we trust the client BUT mostly we trust the ID exists.

        // 2. Update User's workshop_id
        const { error } = await supabase
            .from('users')
            .update({ workshop_id: targetWorkshopId })
            .eq('id', userId);

        if (error) throw error;
        return true;
    },

    /**
     * Claim a workshop (Orphaned/Legacy)
     * Uses RPC 'claim_workshop' to bypass RLS restrictions
     */
    async claimWorkshop(userId: string, workshopId: string) {
        // Use RPC function to bypass RLS "Catch-22"
        const { data, error } = await supabase.rpc('claim_workshop', {
            target_workshop_id: workshopId,
            new_owner_id: userId
        });

        if (error) {
            console.error("RPC Claim Error:", error);
            throw error;
        }

        // RPC returns boolean directly: true = success, false = fail
        // If data is false, check if we already own it
        if (data === false) {
            const { data: check } = await supabase
                .from('workshops')
                .select('owner_id')
                .eq('id', workshopId)
                .single();

            if (check?.owner_id === userId) return true;

            throw new Error("Gagal klaim: Toko sudah dimiliki orang lain.");
        }

        return true;
    },

    /**
     * Get workshops that have NO owner (Legacy/Orphaned)
     */
    async getOrphanedWorkshops() {
        const { data, error } = await supabase
            .from('workshops')
            .select('*')
            .is('owner_id', null);

        if (error) throw error;
        return data || [];
    },

    /**
     * Update Branch Details & Status
     */
    async updateBranch(workshopId: string, updates: Partial<Workshop>) {
        const { error } = await supabase
            .from('workshops')
            .update(updates)
            .eq('id', workshopId);

        if (error) throw error;
        return true;
    },

    /**
     * Get Branch Admin for a specific workshop
     */
    async getBranchAdmin(workshopId: string) {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('workshop_id', workshopId)
            .eq('role', 'branch_admin')
            .maybeSingle();

        if (error) throw error;
        return data;
    },

    /**
     * Update Branch Admin Credentials
     */
    async updateBranchAdmin(userId: string, phone: string, pin?: string) {
        const updates: any = { phone };

        if (pin && pin.length >= 4) {
            const bcrypt = await import('bcryptjs');
            const salt = await bcrypt.genSalt(10);
            updates.pin = await bcrypt.hash(pin, salt);
        }

        const { error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', userId);

        if (error) throw error;
        return true;
    }
};
