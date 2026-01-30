
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

console.log("Moota Callback Function Up!");

serve(async (req) => {
    try {
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        const body = await req.json();
        console.log("Received Webhook Body:", JSON.stringify(body));

        // Moota sends mutations in an array [ { ... } ]
        const mutations = Array.isArray(body) ? body : (body.mutations || [body]);
        const results = [];

        for (const mut of mutations) {
            // Check if it's an income (Credit) - sometimes Moota sends 'credit' or 'CR'
            const isIncome = mut.type?.toUpperCase() === 'CR' || mut.type?.toLowerCase() === 'credit' || mut.amount > 0;

            if (isIncome) {
                const amount = typeof mut.amount === 'string' ? parseFloat(mut.amount) : mut.amount;

                // Logic: unique_code is the last 3 digits (1 - 999)
                const uniqueCode = amount % 1000;
                const baseAmount = amount - uniqueCode;

                console.log(`Checking match for Amount: ${amount} (Base: ${baseAmount}, Code: ${uniqueCode})`);

                // 1. Try matching Regular Transactions
                const { data: trans } = await supabase
                    .from('transactions')
                    .select('*')
                    .eq('unique_code', uniqueCode)
                    .eq('total_amount', baseAmount)
                    .in('status', ['pending_payment', 'pending'])
                    .limit(1)
                    .maybeSingle();

                if (trans) {
                    console.log(`Match Found in Transactions: ${trans.id}`);
                    let newStatus = trans.status === 'pending_payment' ? 'pending' : 'paid';

                    await supabase.from('transactions')
                        .update({ status: newStatus, payment_method: 'transfer' })
                        .eq('id', trans.id);

                    results.push({ id: trans.id, type: 'transaction', status: newStatus });
                    continue; // Match found, skip to next mutation
                }

                // 2. Try matching Top Up Transactions
                const { data: topup } = await supabase
                    .from('topup_transactions')
                    .select('*')
                    .eq('unique_code', uniqueCode)
                    .eq('amount', baseAmount)
                    .eq('status', 'pending')
                    .limit(1)
                    .maybeSingle();

                if (topup) {
                    console.log(`Match Found in TopUps: ${topup.id}`);
                    await supabase.from('topup_transactions')
                        .update({ status: 'paid', payment_method: 'transfer' })
                        .eq('id', topup.id);

                    results.push({ id: topup.id, type: 'topup', status: 'paid' });
                } else {
                    console.log(`No match found for Amount ${amount} among pending records.`);
                }
            }
        }

        return new Response(JSON.stringify({ processed: results.length, details: results }), {
            headers: { "Content-Type": "application/json" }
        });

    } catch (error: any) {
        console.error("Critical Webhook Error:", error);
        return new Response(JSON.stringify({ error: error.message }), { status: 400 });
    }
});

