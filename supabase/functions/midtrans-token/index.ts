import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    // 1. Ambil Server Key (Sesuai settingan kamu yang sudah jalan di POS)
    const serverKey = Deno.env.get('MIDTRANS_SERVER_KEY')
    if (!serverKey) throw new Error("Server Key belum disetting!")

    // 2. Baca Body
    const { order_id, gross_amount, customer_name, customer_email } = await req.json()

    console.log(`Request Masuk -> ID: ${order_id}, Amount: ${gross_amount}`)

    // 3. VALIDASI & KONVERSI DATA (KUNCI PERBAIKANNYA DI SINI)
    // Pastikan gross_amount menjadi NUMBER bulat, bukan string
    const finalAmount = Math.round(Number(gross_amount));

    if (isNaN(finalAmount) || finalAmount <= 0) {
      throw new Error("Gross Amount harus berupa angka valid!")
    }

    // 4. Kirim ke Midtrans
    const authString = btoa(serverKey + ':')
    const response = await fetch('https://app.sandbox.midtrans.com/snap/v1/transactions', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: order_id,
          gross_amount: finalAmount // Pakai yang sudah diconvert
        },
        credit_card: { secure: true },
        customer_details: {
          first_name: customer_name || "User",
          email: customer_email || "user@example.com"
        }
      })
    })

    const data = await response.json()
    console.log("Response Midtrans:", data)

    if (response.status >= 400) {
      throw new Error(data.error_messages?.join(', ') || "Gagal request ke Midtrans")
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error("FUNCTION ERROR:", error.message)
    // Kirim status 400 biar frontend tau errornya apa, jangan 500
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})