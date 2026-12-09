# Monarch Dublaj

Next.js App Router + TypeScript + Supabase tabanlı, gerçek veri kullanan başlangıç sürümü. İçerikler boş başlar; sahte proje, kullanıcı veya istatistik yoktur. Video dosyaları sunucuda depolanmaz.

## Kurulum

1. ZIP'i çıkarın. Node.js 22+ ve Git kurun. Proje klasöründe `npm ci` çalıştırın.
2. GitHub'da özel depo açın, dosyaları yükleyin. `.env.local`, node_modules ve .next yüklemeyin.
3. Supabase'de yeni proje oluşturun. SQL Editor üzerinden sırayla `supabase/migrations/001_core.sql`, `002_hardening.sql`, `003_email.sql` çalıştırın. İlk migration görseller için 5 MB sınırı olan images bucket'ını oluşturur.
4. `.env.example` dosyasını `.env.local` adıyla kopyalayın. Project Settings > API üzerinden proje URL'sini ve public anon anahtarını yerleştirin. Service role key yalnızca isteğe bağlı e-posta işlemcisinin sunucu ortam değişkeninde kullanılabilir; tarayıcıya asla göndermeyin. Site URL'sini ayarlayın.
5. Supabase Auth ayarlarında e-posta doğrulamasını, güçlü parola gereksinimlerini ve izin verilen redirect adreslerini etkinleştirin. Yerel testte localhost:3000 adresini, üretimde kendi adresinizi ekleyin. E-posta teslimi için Auth panelinden SMTP sağlayıcısı yapılandırın.
6. `npm run dev` ve http://localhost:3000 üzerinden normal kayıt yapın. Mail doğrulamasını tamamlayın.
7. **İlk Owner**: yalnızca Supabase SQL Editor'da, kendi doğrulanmış hesabınızın UUID'sini kullanın:
   ```sql
   select id, username from public.profiles;
   insert into public.staff(user_id,owner) values ('KENDI-UUID-DEGERINIZ',true);
   ```
   Owner yalnızca bir tane olabilir. /owner sayfasında TOTP doğrulamasını kurun. Kurtarma ve MFA yönetimini güvenli şekilde planlayın.
8. Owner panelinde önce kategori, sonra proje oluşturun. Proje UUID'sini ilgili bölüm ve hero alanlarına yazın. Bölüm için HTTPS MP4/WebM/HLS kaynağı girin. Kullanım hakkınız olan medya kullanın. Hazır medya eklenmemiştir.
9. Vercel'e GitHub deponuzu import edin (Next.js preset). Environment Variables kısmına gerekli ortam değişkenlerini ekleyin, deploy edin. Domains kısmından özel alan adını ekleyin; Vercel'in gösterdiği DNS kayıtlarını kendi DNS sağlayıcınızda oluşturun. Supabase Auth redirect ayarlarını gerçek alan adına göre güncelleyin.
10. Discord bağlantısı mevcut resmi adresi kullanır. OAuth ve bot rol atama etkin değildir.
11. Güncellemelerde migration'ları sırasıyla uygulayın. Önce staging Supabase projesinde deneyin, üretim verilerini düzenli yedekleyin ve geri yükleme testi yapın.

## İzinler
Owner dışında yetkilendirilmiş hesaplar, staff tablosuna Owner tarafından eklenir. permissions alanına aşağıdaki izinler liste halinde yazılabilir: projects.view/create/edit/delete (her biri ayrı tam ad), episodes.create/edit/delete/publish, hero.manage, images.upload, applications.view/review/approve/reject, application_forms.manage, team.manage, users.suspend, reports.view/resolve, comments.moderate, audit_logs.view. TOTP AAL2 şartı veritabanında uygulanır. Yönetici paneli sunucu tarafında oturum ve staff kaydı kontrol eder; doğrudan Supabase API istekleri RLS tarafından sınırlanır. Owner ve diğer yöneticiler mevcut yaptırım modülü ile askıya alınamaz. Yetki değişiklikleri veritabanından yeniden okunur.

## Teknik sınırlar ve tamamlanması gerekenler
Bu paket tüm 35 bölümün eksiksiz üretim sürümü değildir. Gerçek Supabase servisi bağlı olmadığı için migration'lar canlı PostgreSQL'de, oturumlar, e-posta, storage, MFA ve yetki atlatma senaryoları uçtan uca denenmemiştir. Üretime geçmeden güvenlik değerlendirmesi gereklidir.
- Mevcut: e-posta kayıt/giriş/sıfırlama, profil, proje/bölüm ve kaynak CRUD, hero CRUD/yükleme, filtre/arama, favori, izleme ilerlemesi, temel yorum/spoiler, başvuru kategorisi/soru oluşturma, başvuru durumu ve site içi bildirim, ekip, şikayetler, hesap yaptırımı, MFA, ayrıntılı izin listesi, denetim kayıtları, e-posta şablonları ve kuyruk işlemcisi, sitemap.
- Eksik veya kısmi: otomatik e-posta zamanlayıcısının harici yapılandırması, Discord OAuth/bot, ayrıntılı kullanıcı/rol yönetimi ve dashboard istatistikleri, popülerlik, özel embed sağlayıcılar, yorum cevap/beğeni/sabitleme, oyuncu kadrosu, başvuru notları, çoklu seçim soruları, site ayarları paneli, gizlilik ve hesap silme, özel yasal sayfalar, SEO proje metadata, tam mobil tarayıcı testleri, CAPTCHA/CSP ve genişletilmiş güvenlik testleri.
- SQL kaynak kontrol testleri güvenlik denetiminin yerini tutmaz. RLS'nin tüm rollerle gerçek REST istekleri üzerinden sınanması gerekir.
- Yalnızca talimattaki renk paleti kullanılmıştır; ayrı CSS dosyası bu teslimata eklenmemiştir.

## Kontroller
`npm run lint`, `npm run typecheck`, `npm test` ve `npm run build`.

## Başvuru e-postaları
003 migration durum değişikliklerini e-posta kuyruğuna ekler. Resend hesabında gönderen alan adınızı doğrulayın. Vercel sunucu ortamında SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, EMAIL_FROM ve uzun rastgele CRON_SECRET ayarlayın. Güvenilir bir HTTPS zamanlayıcıdan /api/email/dispatch adresine GET isteği ve Authorization: Bearer CRON_SECRET başlığı gönderin. Zamanlayıcı bu paket tarafından kurulmaz; etkin değilse e-postalar kuyrukta kalır. Başarısız gönderimler en fazla 5 kez denenir. Site içi bildirimler bundan bağımsız çalışır.

### Doğrulama sonucu
Bu paketin oluşturulduğu ortamda Next.js 15.5.29 production build ve TypeScript kontrolleri başarıyla tamamlandı. ESLint: 0 hata, 7 uyarı (harici görseller, hook bağımlılığı ve ESLint yapılandırma biçimi). 3 statik kaynak testi geçti. Canlı Supabase/Resend hesabı ve gerçek medya kaynakları olmadan entegrasyon testi yapılmadı.
