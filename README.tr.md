<p align="center">
  <img src="https://raw.githubusercontent.com/selimstone/repolens/readme-assets/screenshots/repolens-dashboard.png" alt="RepoLens canlı kontrol paneli" width="100%" />
</p>

<h1 align="center">RepoLens</h1>

<p align="center"><strong>Kod tabanınızın yapısını görün.</strong><br />GitHub depolarını mimari, bağımlılık ve kod sağlığı açısından keşfedin.</p>

<p align="center"><a href="https://repolenstwo.vercel.app">Canlı uygulama</a> · <a href="https://github.com/selimstone/repolens">Kaynak kodu</a></p>

> [English](README.md) · **Türkçe** · [Deutsch](README.de.md)

RepoLens, bir GitHub deposunu dosyalar, modüller ve bağımlılıklar arasında gezilebilen bir çalışma alanına dönüştürür. Statik analiz; mimari grafiği, kod sağlığı bulgularını ve dosya değişikliklerinin olası etkilerini anlamaya yardımcı olur.

## Özellikler

- **GitHub çalışma alanı:** GitHub hesabınızı bağlayın, erişebildiğiniz depoları listeleyin ve bir depo seçin.
- **Depo analizi:** Kaynak dosyalardaki import ilişkilerini, fonksiyonları, sınıfları, bileşenleri, karmaşıklığı ve ayrıştırma hatalarını inceleyin.
- **Architecture Explorer:** Dosya bağımlılıklarını etkileşimli grafikte keşfedin; dosyaları arayın ve bağlantısız düğümleri görün.
- **File Explorer:** Depo ağacında gezinip dosyaları sekmelerde açın; kodu renklendirilmiş görüntüleyin ve kopyalayın.
- **Code Health:** Döngüsel bağımlılıkları, çözümlenemeyen importları, olası kullanılmayan dosyaları, büyük/karmaşık dosyaları ve sözdizimi hatalarını inceleyin.
- **Impact Analysis:** Bir dosyanın doğrudan ve dolaylı bağımlılarını izleyerek olası değişiklik etkisini değerlendirin.
- GitHub etkinliklerini filtreleyin ve tarihe göre sıralayın.
- **Global arama:** Depolar, analiz edilmiş dosyalar ve bileşenlerde arama. `Ctrl+K` (macOS: `⌘K`), ok tuşları, `Enter` ve `Escape` ile kullanılır.
- Hesap/uygulama ayarları ve tarayıcıda saklanan arayüz dili tercihi.
- Masaüstü, tablet ve mobil uyumlu koyu temalı çalışma alanı.

## Mimari ve veri akışı

```mermaid
flowchart LR
  U[Tarayıcı / React çalışma alanı] -->|Supabase oturumuyla| A[Next.js Route Handlers]
  A -->|Kullanıcının GitHub token'ı| G[GitHub REST API]
  A -->|Seçili depo| S[Supabase Auth ve PostgreSQL]
  G -->|Ağaç ve kaynak dosyalar| P[Statik analiz motoru]
  P -->|Grafik, ölçümler ve bulgular| U
```

Uygulama **Next.js App Router** kullanır. `src/app/page.tsx` istemci tarafındaki ana çalışma alanını ve görünüm durumunu yönetir; `src/components/` arayüz bileşenlerini içerir. GitHub OAuth, Supabase Auth üzerinden yürütülür; `src/app/auth/callback/route.ts` OAuth kodunu Supabase oturumuna dönüştürür. GitHub API çağrıları Next.js route handler'larından yapılır ve kullanıcının GitHub sağlayıcı token'ını kullanır. Token `NEXT_PUBLIC_` değişkeni değildir.

Analiz endpoint'i depo ağacını ve belirlenen sınırlar içindeki kaynak blob'larını alır. JavaScript/TypeScript, TypeScript Compiler API ile; Python, Java, Go ve Rust ise Tree-sitter WASM ile ayrıştırılır. `src/lib/analyzer.ts` ortak ölçüm ve bağımlılık çözümlemesini, `src/lib/polyglot-analyzer.ts` diğer dillerin ayrıştırmasını yürütür. Sonuçlar grafik ve bulgu görünümlerine aktarılır.

Seçili depo bilgisi kullanıcı başına `public.selected_repositories` tablosunda saklanır. Kaynak kodlar Supabase'e kaydedilmez; analiz ve dosya içeriği istek sırasında alınır. Arayüz dili tercihi tarayıcıda tutulur.

### Önemli dizinler

| Yol | Sorumluluk |
|---|---|
| `src/app/` | App Router sayfaları, metadata ve API route handler'ları |
| `src/app/api/github/` | GitHub depo, etkinlik, ağaç, dosya ve analiz API'leri |
| `src/app/auth/callback/` | Supabase OAuth callback'i |
| `src/components/` | Çalışma alanı ve analiz görünümleri |
| `src/lib/analyzer.ts` | TypeScript/JavaScript ve ortak analiz |
| `src/lib/polyglot-analyzer.ts` | Tree-sitter tabanlı çok dilli analiz |
| `src/lib/supabase/` | Tarayıcı ve sunucu Supabase istemcileri |
| `supabase/migrations/` | Veritabanı güvenlik ve şema geçişleri |
| `tests/` | Node.js testleri |
| `.github/workflows/` | CI ve README görseli iş akışları |

## Dil desteği

### Statik analiz

| Dil | Uzantılar | Ayrıştırıcı |
|---|---|---|
| JavaScript | `.js`, `.jsx` | TypeScript Compiler API |
| TypeScript | `.ts`, `.tsx` | TypeScript Compiler API |
| Python | `.py` | Tree-sitter WASM |
| Java | `.java` | Tree-sitter WASM |
| Go | `.go` | Tree-sitter WASM |
| Rust | `.rs` | Tree-sitter WASM |

Analiz statik importları, dosya/metrik bilgilerini ve dilin desteklediği yapıları çıkarır; derleyici veya tam semantik analiz değildir. Dinamik yükleme, framework'lerin örtük kullandığı dosyalar ve bazı dil özellikleri grafikte görünmeyebilir. “Unused” bulgusu silme önerisi değil, inceleme ipucudur.

### Dosya görüntüleme

File Explorer JSON/YAML/TOML, Markdown, CSS/HTML/SVG, shell/PowerShell, SQL, GraphQL ve proje manifestleri gibi yaygın yapılandırma, dokümantasyon, web, script ve veritabanı dosyalarını görüntüleyebilir. Görüntüleme desteği statik analiz desteği anlamına gelmez.

Arayüz dilleri: English, Türkçe, Deutsch ve Français. Tarih ve sayılar seçili dile göre biçimlendirilir.

## Teknoloji yığını

| Katman | Teknoloji |
|---|---|
| Uygulama | Next.js 16 App Router, React 19, TypeScript |
| Stil | Tailwind CSS 4 ve özel tasarım token'ları |
| Kimlik doğrulama/veri | Supabase Auth, PostgreSQL, `@supabase/ssr` |
| GitHub | GitHub OAuth ve REST API |
| JS/TS analiz | TypeScript Compiler API |
| Çok dilli analiz | `web-tree-sitter`, Tree-sitter WASM grammars |
| Grafik | React Flow (`@xyflow/react`) ve Dagre |
| Kod renklendirme | Shiki |
| İkonlar | Lucide React |
| Dağıtım/otomasyon | Vercel, GitHub Actions, Node.js testleri, Playwright smoke testleri |

## Yerel geliştirme

### Gereksinimler ve kurulum

Node.js 22+, npm, Supabase projesi ve GitHub OAuth uygulaması gerekir.

```bash
git clone https://github.com/selimstone/repolens.git
cd repolens
npm ci
```

Kök dizinde `.env.local` oluşturun:

```env
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Eski kurulumlarda `NEXT_PUBLIC_SUPABASE_ANON_KEY` desteklenir; yeni kurulumlarda publishable key tercih edilir. Service-role key, GitHub OAuth client secret veya kullanıcı token'larını `NEXT_PUBLIC_` değişkenlerine koymayın ve kaynak kontrolüne eklemeyin.

### Supabase ve GitHub OAuth

1. Supabase projesinin URL ve publishable key değerlerini alın.
2. Supabase Authentication'da GitHub sağlayıcısını etkinleştirip OAuth client ID/secret değerlerini girin.
3. Supabase'in verdiği callback URL'sini GitHub OAuth uygulamasına authorization callback URL olarak ekleyin.
4. Supabase redirect allow-list'ine `http://localhost:3000/auth/callback` ve `https://repolenstwo.vercel.app/auth/callback` adreslerini ekleyin.
5. Migration tabloyu oluşturmadığı için `public.selected_repositories` tablosunu oluşturun (zaten varsa atlayın):

```sql
create table public.selected_repositories (
  user_id uuid primary key references auth.users(id) on delete cascade,
  repo_id bigint not null,
  name text not null,
  full_name text not null,
  description text,
  url text not null,
  language text,
  default_branch text not null,
  is_private boolean not null default false,
  selected_at timestamptz not null default now()
);
```

6. `supabase/migrations/20261225095529_harden_selected_repositories_access.sql` migration'ını uygulayın. RLS'yi etkinleştirir, Data API izinlerini sınırlar ve CRUD politikalarını `auth.uid()` ile kullanıcıya bağlar.

GitHub bağlantısı `read:user repo` scope'larını ister. Geliştirme sunucusunu başlatmak için `npm run dev` çalıştırıp `http://localhost:3000` adresini açın.

### Kontroller

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

GitHub Actions test, lint, TypeScript, production build ve tarayıcı smoke testlerini çalıştırır. Başarılı `main` CI sonrasında ayrı workflow, üretim ekran görüntüsünü `readme-assets` dalında yeniler.

## API rotaları

| Metot/yol | Amaç |
|---|---|
| `GET /api/github/repos` | Kullanıcının erişebildiği depoları listeler |
| `GET /api/github/activity?locale=en` | GitHub etkinliklerini getirir, dile göre metin üretir |
| `GET /api/github/tree?owner=...&repo=...&branch=...` | Desteklenen kaynak dosyaların ağaç bilgisini döndürür |
| `POST /api/github/analyze` | `owner`, `repo` ve isteğe bağlı `branch` ile dalı analiz eder |
| `GET /api/github/file?...` | Tree/path/blob eşleşmesini doğrulayarak ve boyut sınırı uygulayarak dosya getirir |
| `GET /auth/callback?code=...` | OAuth kodunu Supabase oturumuna dönüştürür |

GitHub proxy rotaları oturum ve GitHub erişim token'ı gerektirir. İstekler sabit GitHub host'una yapılır; depo, dal ve dosya girdileri doğrulanır.

## Analiz sınırları

- Depo listeleme: en fazla 10 sayfa (1.000 depo).
- Ağaç endpoint'i: 20.000 girdiyi aşan veya GitHub tarafından kesilmiş ağaçları reddeder.
- Analiz: en fazla 200 kaynak dosyası.
- Tek kaynak dosyası: en fazla 500 KiB; analiz toplamı: 5 MiB.
- Blob indirmeleri: en fazla 8 eşzamanlı işçi, timeout ve sınırlı retry.
- File Explorer'da tek dosya: 500 KiB; blob yanıtı akış sırasında da sınırlandırılır.

Büyük depolar File Explorer'da daha geniş kapsamda gezilebilir; statik analiz seçilmiş kaynak kümesini ve kapsama bilgisini döndürür. Analiz dışındaki yapılandırma/dokümantasyon dosyaları analiz limitlerine dahil değildir.

## Güvenlik ve veri kullanımı

- GitHub erişimi oturum açmış kullanıcının yetkileriyle sınırlıdır.
- GitHub token'ı public environment variable değildir. OAuth client secret ve Supabase service-role key sunucu tarafında gizli tutulmalıdır.
- `selected_repositories` üzerinde RLS açık olmalı ve her satırın `user_id` değeri oturum kullanıcısıyla eşleşmelidir.
- Dosya endpoint'i istenen yol ve blob SHA'sını depo ağacında eşleştirir; dosya ve yanıt boyutlarını sınırlar.
- `.env.local`, OAuth secret'ları, service-role key'leri ve kullanıcı token'larını commit etmeyin.

## Bağlantılar

- Canlı uygulama: [repolenstwo.vercel.app](https://repolenstwo.vercel.app)
- Kaynak kodu: [github.com/selimstone/repolens](https://github.com/selimstone/repolens)

---
<p align="center"><sub>Kodunuzu yalnızca gezmek değil, anlamak için.</sub></p>
