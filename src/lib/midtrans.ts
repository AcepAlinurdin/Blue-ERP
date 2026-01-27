// file: lib/midtrans.ts
import midtransClient from 'midtrans-client';

// Pastikan key ini ada di .env.local kamu
const snap = new midtransClient.Snap({
    isProduction: false, // ganti true jika sudah live
    serverKey: process.env.MIDTRANS_SERVER_KEY, // SERVER KEY (Rahasia)
    clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY // CLIENT KEY (Boleh public)
});

export default snap;