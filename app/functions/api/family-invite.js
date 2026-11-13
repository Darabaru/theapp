export async function onRequestPost({request, env}) {
  const reply = (status, message) => Response.json({message}, {status,headers:{"Cache-Control":"no-store"}});
  if (request.headers.get("Origin") !== new URL(request.url).origin) return reply(403,"Permintaan tidak diizinkan.");
  const auth = request.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return reply(401,"Masuk kembali.");
  let email;
  try { email=(await request.json()).email.trim().toLowerCase(); }
  catch { return reply(400,"Periksa email tujuan."); }
  const db = await fetch(env.FAMILY_SUPABASE_URL+"/rest/v1/rpc/invite_household_email",{
    method:"POST",headers:{apikey:env.FAMILY_PUBLIC_KEY,Authorization:auth,"Content-Type":"application/json"},
    body:JSON.stringify({p_email:email})
  });
  if (!db.ok) return reply(400,"Undangan belum dibuat. Periksa alamat email, akun kepala keluarga, dan batas undangan harian.");
  const id=await db.json();
  const sent=await fetch("https://api.resend.com/emails",{method:"POST",
    headers:{Authorization:"Bearer "+env.FAMILY_MAIL_KEY,"Content-Type":"application/json","Idempotency-Key":"family-"+id},
    body:JSON.stringify({from:env.FAMILY_SENDER,to:[email],subject:"Undangan bergabung ke rumah keluarga di DaraBaru",
      text:"Anda diundang bergabung ke rumah keluarga di DaraBaru. Masuk menggunakan email ini di https://warga.darabaru.online/warga/keluarga lalu pilih Setujui atau Tolak. Jika belum memiliki akun, daftar terlebih dahulu."})
  });
  return sent.ok ? reply(200,"Undangan dikirim. Menunggu jawaban penerima.") :
    reply(502,"Undangan tersimpan di portal. Pengiriman email belum berhasil, silakan kirim ulang.");
}
