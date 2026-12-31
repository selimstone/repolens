<p align="center">
  <img src="https://raw.githubusercontent.com/selimstone/repolens/readme-assets/screenshots/repolens-dashboard.png" alt="RepoLens canlı kontrol paneli" width="100%" />
</p>

<h1 align="center">RepoLens</h1>

<p align="center">
  <strong>Kod tabanınızın yapısını görün.</strong><br />
  GitHub depolarını mimari, bağımlılık ve kod sağlığı açısından keşfedin.
</p>

<p align="center">
  <a href="https://repolenstwo.vercel.app">Canlı uygulama</a> ·
  <a href="https://github.com/selimstone/repolens">Kaynak kodu</a>
</p>

<p align="center">
  <img alt="Next.js 16.5.3" src="https://img.shields.io/badge/Next.js-16.5.3-20232a?logo=next.js" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth%20%26%20Postgres-3ECF8E?logo=supabase&logoColor=white" />
</p>

<p align="center">
  <a href="https://github.com/sponsors/selimstone">
    <img src="https://img.shields.io/badge/Sponsor-Selim%20on%20GitHub-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="GitHub üzerinden destek ol" />
  </a>
</p>

RepoLens, bir GitHub deposunu dosyalar, modüller ve bağımlılıklar arasında gezilebilen bir çalışma alanına dönüştürür. Statik analiz; mimari grafiği, kod sağlığı bulgularını ve dosya değişikliklerinin olası etkilerini anlamaya yardımcı olur.

## Neler sunar?

- **GitHub çalışma alanı:** GitHub hesabınızı bağlayın, erişebildiğiniz depoları listeleyin ve bir depoyu çalışma alanınız olarak seçin.
- **Depo analizi:** Kaynak dosyalardaki import ilişkilerini, fonksiyonları, sınıfları, bileşenleri, karmaşıklığı ve ayrıştırma hatalarını inceleyin.
- **Architecture Explorer:** Dosya bağımlılıklarını etkileşimli grafikte keşfedin; dosyaları arayın ve bağlantısız düğümleri görün.
- **File Explorer:** Depo ağacında klasör ve dosyalara göz atın, yolları arayın, birden fazla dosyayı sekmelerde açın ve kodu renklendirilmiş olarak görüntüleyip kopyalayın.
- **Code Health:** Döngüsel bağımlılıkları, çözümlenemeyen importları, olası kullanılmayan dosyaları, büyük ve karmaşık dosyaları ve sözdizimi hatalarını inceleyin.
- **Impact Analysis:** Bir dosyanın doğrudan ve dolaylı bağımlılarını izleyerek olası değişiklik etkisini değerlendirin.
- **GitHub etkinliği:** Hesap etkinliklerini filtreleyin ve tarihe göre sıralayın.
- **Global arama:** Depolar, analiz edilmiş dosyalar ve bileşenler arasında arama yapın. `Ctrl+K` (macOS'te `⌘K`) ile açın; ok tuşlarıyla gezinin, `Enter` ile seçin, `Escape` ile kapatın.
- **Ayarlar ve dil tercihi:** Hesap ve uygulama ayarlarını yönetin. Arayüz dilini seçin; tercih tarayıcıda saklanır.
- **Uyumlu arayüz:** Masaüstü, tablet ve mobil ekranlarda çalışan koyu temalı çalışma alanı.

## Mimari ve veri akışı

```mermaid
flowchart LR
  U[Tarayıcı / React çalışma alanı] -->|Supabase oturumuyla| A[Next.js Route Handlers]
  A -->|Kullanıcının GitHub sağlayıcı token'ı| G[GitHub REST API]
  A -->|Seçili depo| S[Supabase Auth ve PostgreSQL]
  G -->|Ağaç ve kaynak dosyalar| P[Statik analiz motoru]
  P -->|Grafik, ölçümler ve bulgular| U
  U --> C[Architecture Explorer · File Explorer · Code Health · Impact Analysis]
```

Uygulama **Next.js App Router** üzerinde çalışır. `src/app/page.tsx` istemci tarafındaki ana çalışma alanını ve görünüm durumunu yönetir. `src/components/` altındaki bileşenler grafik, dosya gezgini, kod sağlığı, etki analizi ve GitHub bağlantısı gibi arayüz parçalarını sağlar.

GitHub OAuth, Supabase Auth üzerinden yürütülür. `src/app/auth/callback/route.ts` OAuth kodunu Supabase oturumuna dönüştürür. GitHub API çağrıları Next.js route handler'ları üzerinden yapılır; depoya erişim kullanıcının GitHub oturumundaki sağlayıcı token'ına bağlıdır. Uygulama token'ı `NEXT_PUBLIC_` ortam değişkeni olarak tanımlamaz.

Analiz endpoint'i depo ağacını ve sınırlar dahilindeki kaynak blob'larını alır. JavaScript ve TypeScript dosyaları TypeScript Compiler API ile; Python, Java, Go ve Rust dosyaları Tree-sitter WASM ile ayrıştırılır. `src/lib/analyzer.ts` ortak ölçümleri ve bağımlılık çözümlemesini, `src/lib/polyglot-analyzer.ts` diğer dillerin ayrıştırmasını yürütür. Sonuçlar grafik ve bulgu görünümlerine aktarılır.

Seçili depo bilgisi `public.selected_repositories` tablosunda kullanıcı başına saklanır. Kaynak kodlar Supabase tablosuna kaydedilmez; analiz ve dosya içeriği istekler sırasında alınır ve çalışma alanında görüntülenir. Arayüz dili tercihi tarayıcıda tutulur.

### Önemli dizinler

| Yol | Sorumluluk |
|---|---|
| `src/app/` | App Router sayfaları, metadata ve API route handler'ları |
| `src/app/api/github/` | GitHub depo, etkinlik, ağaç, dosya ve analiz API'leri |
| `src/app/auth/callback/` | Supabase OAuth callback'i |
| `src/components/` | Çalışma alanı ve analiz görünümleri |
| `src/lib/analyzer.ts` | TypeScript/JavaScript ve ortak analiz mantığı |
| `src/lib/polyglot-analyzer.ts` | Tree-sitter tabanlı çok dilli analiz |
| `src/lib/supabase/` | Tarayıcı ve sunucu Supabase istemcileri |
| `supabase/migrations/` | Veritabanı güvenlik ve şema geçişleri |
| `tests/` | Node.js testleri |
| `.github/workflows/` | CI ve README ekran görüntüsü iş akışları |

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

Analiz; statik importları, dosya/metrik bilgilerini ve dilin desteklediği yapıları çıkarır. Bu bir derleyici veya tam dil semantiği analizi değildir. Dinamik yükleme, framework tarafından örtük kullanılan dosyalar ve bazı dil özellikleri statik bağımlılık grafiğinde görünmeyebilir. Bu nedenle “unused” bulgusu silme önerisi değil, inceleme ipucudur.

### Dosya görüntüleme

File Explorer ayrıca yaygın yapılandırma, dokümantasyon, web, script ve veritabanı dosyalarını görüntüleyebilir. Örnekler: JSON/YAML/TOML, Markdown, CSS/HTML/SVG, shell/PowerShell, SQL, GraphQL ve proje manifestleri. Dosya görüntüleme desteği, bu dosyaların statik analiz edildiği anlamına gelmez.

### Arayüz dilleri

- English
- Türkçe
- Deutsch
- Français

Tarih ve sayılar seçili arayüz diline göre biçimlendirilir.

## Teknoloji yığını

| Katman | Teknoloji |
|---|---|
| Uygulama | Next.js 16 App Router, React 19, TypeScript |
| Stil | Tailwind CSS 4 ve özel tasarım token'ları |
| Kimlik doğrulama ve veri | Supabase Auth, PostgreSQL, `@supabase/ssr` |
| GitHub entegrasyonu | GitHub OAuth ve REST API |
| JS/TS analizi | TypeScript Compiler API |
| Çok dilli analiz | `web-tree-sitter`, Tree-sitter WASM grammars |
| Grafik | React Flow (`@xyflow/react`) ve Dagre |
| Kod renklendirme | Shiki |
| İkonlar | Lucide React |
| Dağıtım | Vercel |
| Otomasyon | GitHub Actions, Node.js testleri ve Playwright smoke testleri |

## Yerel geliştirme

### Gereksinimler

- Node.js 22 veya üzeri
- npm
- Bir Supabase projesi
- GitHub OAuth uygulaması

### Kurulum

```bash
git clone https://github.com/selimstone/repolens.git
cd repolens
npm ci
```

Proje kökünde `.env.local` dosyası oluşturun:

```env
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Eski kurulumlar için `NEXT_PUBLIC_SUPABASE_ANON_KEY` desteklenmeye devam eder; yeni kurulumlarda publishable key tercih edin. Service-role anahtarını, GitHub OAuth client secret'ını veya kullanıcı erişim token'larını `NEXT_PUBLIC_` değişkenlerine koymayın ve kaynak kontrolüne eklemeyin.

### Supabase ve GitHub OAuth

1. Supabase projesi oluşturup proje URL'sini ve publishable key'i alın.
2. Supabase Authentication içinde GitHub sağlayıcısını etkinleştirin ve GitHub OAuth uygulamanızın client ID/secret değerlerini sağlayıcı ayarlarına girin.
3. Supabase'in gösterdiği OAuth callback URL'sini GitHub OAuth uygulamasının authorization callback URL'si olarak ekleyin.
4. Supabase redirect URL allow-list'ine yerel adresi (`http://localhost:3000/auth/callback`) ve üretim adresini (`https://repolenstwo.vercel.app/auth/callback`) ekleyin.
5. `public.selected_repositories` tablosunu oluşturun. Mevcut migration tabloyu oluşturmuyor; tablo zaten varsa bu adımı atlayın. Beklenen temel yapı:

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

6. `supabase/migrations/20261225095529_harden_selected_repositories_access.sql` migration'ını uygulayın. Bu migration RLS'yi etkinleştirir, Data API izinlerini sınırlar ve CRUD politikalarını `auth.uid()` ile kullanıcıya bağlar.

GitHub bağlantısı `read:user repo` scope'larını ister. Kullanıcı GitHub'a bağlandıktan sonra uygulama hesabın erişebildiği depoları ve etkinlikleri alabilir.

### Geliştirme sunucusu

```bash
npm run dev
```

`http://localhost:3000` adresini açın.

### Kontroller

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

GitHub Actions; test, lint, TypeScript kontrolü, production build ve tarayıcı smoke testlerini çalıştırır. Başarılı `main` CI çalışmasının ardından ayrı workflow üretim arayüzünün ekran görüntüsünü alıp `readme-assets` dalındaki görseli yeniler.

## API rotaları

| Metot ve yol | Amaç |
|---|---|
| `GET /api/github/repos` | Kullanıcının erişebildiği GitHub depolarını listeler |
| `GET /api/github/activity?locale=en` | GitHub etkinliklerini getirir ve arayüz diline göre metin üretir |
| `GET /api/github/tree?owner=...&repo=...&branch=...` | Desteklenen kaynak dosyaların depo ağacını döndürür |
| `POST /api/github/analyze` | Bir dalı analiz eder; JSON gövdesi `owner`, `repo` ve isteğe bağlı `branch` alanlarını alır |
| `GET /api/github/file?...` | İstenen dosyayı doğrulanmış tree/path/blob eşleşmesi ve boyut sınırıyla getirir |
| `GET /auth/callback?code=...` | OAuth kodunu Supabase oturumuna dönüştürür |

GitHub proxy rotaları oturum ve GitHub erişim token'ı gerektirir. API route'ları GitHub host'una sabit istekler yapar; kullanıcı girdileri depo, dal ve dosya parametreleri olarak doğrulanır.

## Analiz sınırları

GitHub API yükünü ve sunucu belleği kullanımını sınırlamak için:

- Depo listeleme en fazla 10 sayfa, yani 1.000 depo getirir.
- Ağaç endpoint'i 20.000 girdiden büyük veya GitHub tarafından kesilmiş ağaçları reddeder.
- Bir analiz en fazla 200 kaynak dosyasını işler.
- Tek kaynak dosyası en fazla 500 KiB olabilir; toplam indirilen analiz içeriği 5 MiB ile sınırlıdır.
- Blob indirmeleri en fazla 8 eşzamanlı işçiyle yürütülür; istekler timeout ve sınırlı retry kullanır.
- File Explorer'da tek dosya görüntüleme sınırı 500 KiB'dir. Blob yanıtı akış sırasında ayrıca sınırlandırılır.

Büyük depolar File Explorer'da daha geniş kapsamda gezilebilir; statik analiz ise kapsama bilgisiyle dönen seçilmiş kaynak kümesini işler. Analiz dışındaki yapılandırma ve dokümantasyon dosyaları analiz limitlerine dahil edilmez.

## Güvenlik ve veri kullanımı

- GitHub API erişimi, oturum açmış kullanıcının GitHub yetkileriyle sınırlandırılır.
- GitHub token'ı public environment variable olarak kullanılmaz; OAuth client secret ve Supabase service-role key sunucu tarafında gizli tutulmalıdır.
- `selected_repositories` tablosunda RLS açık olmalı; her satırın `user_id` değeri oturum kullanıcısıyla eşleşmelidir.
- Dosya endpoint'i istenen yol ile blob SHA'sını analiz edilmiş depo ağacında eşleştirir ve dosya/yanıt boyutlarını sınırlar.
- `.env.local`, OAuth secret'ları, service-role key'leri veya kullanıcı token'larını commit etmeyin.

## Canlı uygulama

- Uygulama: [repolenstwo.vercel.app](https://repolenstwo.vercel.app)
- Kaynak kodu: [github.com/selimstone/repolens](https://github.com/selimstone/repolens)

---

<p align="center"><sub>Kodunuzu yalnızca gezmek değil, anlamak için.</sub></p>
