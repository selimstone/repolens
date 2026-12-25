"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Locale = "en" | "tr" | "de" | "fr";
export const localeOptions = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "tr", label: "Turkish", nativeLabel: "Türkçe" },
  { code: "de", label: "German", nativeLabel: "Deutsch" },
  { code: "fr", label: "French", nativeLabel: "Français" },
] as const;

const storageKey = "repolens.locale";

const dictionaries: Record<Exclude<Locale, "en">, Record<string, string>> = {
  tr: {
    "CODE INTELLIGENCE":"KOD ZEKA PLATFORMU","WORKSPACE":"ÇALIŞMA ALANI","ANALYSIS":"ANALİZ",
    "Dashboard":"Genel Bakış","Architecture":"Mimari","Files":"Dosyalar","Code Health":"Kod Kalitesi","Impact Analysis":"Etki Analizi","Settings":"Ayarlar",
    "Current workspace":"Aktif çalışma alanı","My Projects":"Projelerim","Search":"Ara","Workspace overview":"ÇALIŞMA ALANI ÖZETİ",
    "Welcome to RepoLens":"RepoLens'e hoş geldiniz","Understand your codebase. See the structure behind your code.":"Kod tabanınızı anlayın. Kodunuzun arkasındaki yapıyı keşfedin.",
    "Analysis completed":"Analiz tamamlandı","No analysis yet":"Henüz analiz yok","Awaiting analysis":"Analiz bekleniyor","Total Files":"Toplam dosya","Dependencies":"Bağımlılıklar","Components":"Bileşenler","Findings":"Bulgular",
    "Your Repositories":"Depolarınız","Configure your RepoLens workspace.":"RepoLens çalışma alanınızı yapılandırın.","repositories":"depo","Loading repositories...":"Depolar yükleniyor...","No repositories found.":"Depo bulunamadı.",
    "Open on GitHub":"GitHub'da aç","Private":"Özel","Public":"Herkese açık","No description provided.":"Açıklama eklenmemiş.","Unknown":"Bilinmiyor","Updated":"Güncellendi",
    "Saving...":"Kaydediliyor...","✓ Selected Repository":"✓ Seçili depo","Select Repository":"Depoyu seç","Analyzing...":"Analiz ediliyor...","Analyze Repository":"Depoyu analiz et","Analysis failed":"Analiz başarısız","ANALYSIS COMPLETED":"ANALİZ TAMAMLANDI",
    "Lines":"Satır","Imports":"İçe aktarımlar","Parse Errors":"Ayrıştırma hataları","No React components detected.":"React bileşeni bulunamadı.","Parse error":"Ayrıştırma hatası",
    "Architecture Explorer":"Mimari gezgini","Explore file dependencies and understand how your repository is connected.":"Dosya bağımlılıklarını keşfedin ve deponuzun nasıl bağlandığını görün.","Architecture not available yet":"Mimari henüz hazır değil",
    "Analyze a GitHub repository to visualize its file structure, dependencies and connections.":"Dosya yapısını, bağımlılıkları ve bağlantıları görselleştirmek için bir GitHub deposunu analiz edin.",
    "File Explorer":"Dosya gezgini","Browse your repository and inspect source code.":"Deponuzdaki dosyalara göz atın ve kaynak kodunu inceleyin.","Repository analysis required":"Depo analizi gerekli",
    "Select a GitHub repository and analyze it before browsing its files. Once analysis is complete, the file tree and source viewer will appear here.":"Dosyalara göz atmadan önce bir GitHub deposu seçip analiz edin. Analiz tamamlandığında dosya ağacı ve kaynak görüntüleyici burada görünür.",
    "Checking GitHub connection...":"GitHub bağlantısı kontrol ediliyor...","Reconnect your GitHub account from the header to continue.":"Devam etmek için üst bölümden GitHub hesabınızı yeniden bağlayın.",
    "Selected repository:":"Seçili depo:","Analyzing repository...":"Depo analiz ediliyor...","Analyze selected repository":"Seçili depoyu analiz et","Select a repository":"Bir depo seçin",
    "Complexity, dependency, unused file, and syntax findings will appear here after repository analysis.":"Depo analizinden sonra karmaşıklık, bağımlılık, kullanılmayan dosya ve sözdizimi bulguları burada görünür.",
    "Discover which files may be affected when you change a file in your repository.":"Deponuzdaki bir dosyayı değiştirdiğinizde hangi dosyaların etkilenebileceğini keşfedin.",
    "Awaiting repository analysis":"Depo analizi bekleniyor","Analyze a GitHub repository to explore its file dependencies and potential impact.":"Dosya bağımlılıklarını ve olası etkileri keşfetmek için bir GitHub deposunu analiz edin.",
    "Recent Activity":"Son etkinlikler","Latest GitHub and workspace events":"En yeni GitHub ve çalışma alanı etkinlikleri","Loading recent activity...":"Son etkinlikler yükleniyor...","View on GitHub":"GitHub'da görüntüle",
    "files":"dosya","components":"bileşen","No activity yet":"Henüz etkinlik yok","Your GitHub and repository analysis activity will appear here.":"GitHub ve depo analiz etkinlikleriniz burada görünür.","Workspace ready":"Çalışma alanı hazır",
    "Search repositories, files, components...":"Depolarda, dosyalarda ve bileşenlerde ara...","ESC":"ESC","No results found":"Sonuç bulunamadı","Try another search term.":"Başka bir arama terimi deneyin.","Search across repositories, analyzed files and components":"Depolar, analiz edilen dosyalar ve bileşenlerde ara",
    "Public and private repositories from your GitHub account.":"GitHub hesabınıza bağlı depoları yönetin.","Preferences":"Tercihler","Account":"Hesap","Application":"Uygulama","Close":"Kapat","Manage your connected account.":"Bağlı hesabınızı yönetin.","RepoLens application information.":"RepoLens uygulama bilgileri.",
    "Connected Account":"Bağlı hesap","Your currently authenticated account.":"Oturum açmış hesabınız.","Profile":"Profil","Email unavailable":"E-posta bilgisi yok","Checking...":"Kontrol ediliyor...","Connected":"Bağlı","Not connected":"Bağlı değil","Reconnect required":"Yeniden bağlantı gerekli",
    "GitHub Integration":"GitHub entegrasyonu","Manage your GitHub connection from the dashboard.":"GitHub bağlantınızı kontrol panelinden yönetin.","Analysis Engine":"Analiz motoru",
    "Static repository analysis for JavaScript, JSX, TypeScript and TSX projects.":"JavaScript, JSX, TypeScript, TSX, Python, Java, Go ve Rust projeleri için statik depo analizi.",
    "Language":"Dil","Preferred language":"Tercih edilen dil","Choose the language used across the entire RepoLens interface.":"RepoLens arayüzünün tamamında kullanılacak dili seçin.",
    "Save language preference":"Dil tercihini kaydet","Your GitHub session needs to be renewed.":"GitHub oturumunuzun yenilenmesi gerekiyor.","Unable to verify GitHub connection.":"GitHub bağlantısı doğrulanamadı.",
    "Connection verification failed.":"Bağlantı doğrulaması başarısız.","GitHub User":"GitHub kullanıcısı","GitHub access token not found. Please reconnect.":"GitHub erişim anahtarı bulunamadı. Lütfen yeniden bağlanın.",
    "Unable to check GitHub connection.":"GitHub bağlantısı kontrol edilemedi.","GitHub connection failed.":"GitHub bağlantısı başarısız.","Unable to disconnect GitHub.":"GitHub bağlantısı kesilemedi.",
    "View GitHub profile":"GitHub profilini görüntüle","Reconnect GitHub":"GitHub'ı yeniden bağla","Disconnect GitHub":"GitHub bağlantısını kes","Connecting...":"Bağlanıyor...","Retry connection":"Bağlantıyı yeniden dene","Connect GitHub":"GitHub'a bağlan",
    "Repository Explorer":"Depo gezgini","Analyzed":"Analiz edildi","Folders":"Klasör","Explorer":"Gezgin","Hide sidebar":"Kenar çubuğunu gizle","Show sidebar":"Kenar çubuğunu göster","Find a file...":"Dosya bul...",
    "No files found.":"Dosya bulunamadı.","Demo preview":"Demo önizlemesi","Repository loaded":"Depo yüklendi","Select a file to start exploring":"Keşfetmeye başlamak için bir dosya seçin","Copied":"Kopyalandı","Copy":"Kopyala","Close tab":"Sekmeyi kapat",
    "Explore your codebase":"Kod tabanınızı keşfedin","Select a file from the repository tree to inspect its contents. You can open multiple files and switch between tabs.":"İçeriğini incelemek için depo ağacından bir dosya seçin. Birden fazla dosya açabilir ve sekmeler arasında geçiş yapabilirsiniz.",
    "Loading":"Yükleniyor","folders":"klasör","open":"açık","tab":"sekme","tabs":"sekme","This file type cannot be previewed.":"Bu dosya türünün önizlemesi yapılamıyor.",
    "All files":"Tüm dosyalar","Isolated":"Yalıtılmış","Reset":"Sıfırla","No files to display":"Gösterilecek dosya yok",
    "No supported JavaScript, TypeScript, Python, Java or Go files were found in this repository.":"Bu depoda desteklenen JavaScript, TypeScript, Python, Java, Go veya Rust dosyası bulunamadı.",
    "No matching files":"Eşleşen dosya yok","Try another search or change the active filter.":"Başka bir arama deneyin veya etkin filtreyi değiştirin.","Clear filters":"Filtreleri temizle","Source file":"Kaynak dosya","Selected file":"Seçili dosya",
    "Parse errors":"Ayrıştırma hataları","Used by":"Kullanan dosyalar","Detected components":"Algılanan bileşenler","File metrics":"Dosya ölçümleri","Classes / Structs":"Sınıflar / Yapılar","Complexity":"Karmaşıklık","JSX elements":"JSX öğeleri","State hooks":"State hook'ları","Classes":"Sınıflar","Functions":"Fonksiyonlar","File Inspector":"Dosya denetçisi",
    "Select a file in the graph to inspect its metrics, dependencies and detected components.":"Ölçümlerini, bağımlılıklarını ve algılanan bileşenlerini incelemek için grafikten bir dosya seçin.","Select a node to explore its dependencies.":"Bağımlılıklarını keşfetmek için bir düğüm seçin.",
    "This file does not import any analyzed local files.":"Bu dosya analiz edilen yerel dosyalardan hiçbirini içe aktarmıyor.","No analyzed files import this file.":"Analiz edilen hiçbir dosya bu dosyayı içe aktarmıyor.","Clear search":"Aramayı temizle",
    "Repository code quality and static analysis findings":"Depo kod kalitesi ve statik analiz bulguları","high":"yüksek","medium":"orta","info":"bilgi",
    "Circular Dependencies":"Döngüsel bağımlılıklar","Files connected in dependency cycles":"Bağımlılık döngüleriyle birbirine bağlı dosyalar","Unused Files":"Kullanılmayan dosyalar","Files not reachable through static imports":"Statik içe aktarımlarla erişilemeyen dosyalar",
    "High Complexity":"Yüksek karmaşıklık","Files exceeding the complexity threshold":"Karmaşıklık eşiğini aşan dosyalar","Large Files":"Büyük dosyalar","Files exceeding the line count threshold":"Satır sayısı eşiğini aşan dosyalar",
    "Unresolved Imports":"Çözümlenemeyen içe aktarımlar","Unresolved local dependencies":"Çözümlenemeyen yerel bağımlılıklar","Syntax Errors":"Sözdizimi hataları","Files containing parser errors":"Ayrıştırıcı hatası içeren dosyalar",
    "The language parser detected a syntax error in this file.":"Dil ayrıştırıcısı bu dosyada bir sözdizimi hatası algıladı.","Location information is unavailable.":"Konum bilgisi mevcut değil.",
    "These files depend on each other directly or indirectly, creating a circular dependency.":"Bu dosyalar doğrudan veya dolaylı olarak birbirine bağlı ve döngüsel bağımlılık oluşturuyor.",
    "The import path could not be resolved among the analyzed files. This may be caused by a missing file, an incorrect module path, an unsupported extension, or an external dependency.":"İçe aktarma yolu analiz edilen dosyalar arasında çözümlenemedi. Eksik dosya, hatalı modül yolu, desteklenmeyen uzantı veya harici bağımlılık buna neden olabilir.",
    "No static dependency connection found":"Statik bağımlılık bağlantısı bulunamadı",
    "No static dependency path to this file was found from the detected entry points. This does not necessarily mean the file is unused. Check for dynamic imports, framework-managed entry points, and language-specific loading mechanisms before removing it.":"Algılanan giriş noktalarından bu dosyaya statik bağımlılık yolu bulunamadı. Bu, dosyanın kesinlikle kullanılmadığı anlamına gelmez. Silmeden önce dinamik içe aktarımları, framework giriş noktalarını ve dile özgü yükleme mekanizmalarını kontrol edin.",
    "Analysis Findings":"Analiz bulguları","Select a finding to view its details":"Ayrıntılarını görmek için bir bulgu seçin","No findings detected":"Bulgu algılanmadı","This result covers only the currently available static analysis checks.":"Bu sonuç yalnızca mevcut statik analiz kontrollerini kapsar.",
    "Finding Details":"Bulgu ayrıntıları","Related File":"İlgili dosya","Description":"Açıklama","Technical Details":"Teknik ayrıntılar","No finding selected":"Bulgu seçilmedi",
    "Select a finding from the list to inspect its file path and technical explanation.":"Dosya yolunu ve teknik açıklamasını incelemek için listeden bir bulgu seçin.",
    "Note: Unused file detection is based on the static dependency graph. Dynamically loaded or framework-managed files should be reviewed separately. Complexity scores are heuristic measurements calculated at the file level.":"Not: Kullanılmayan dosya tespiti statik bağımlılık grafiğine dayanır. Dinamik yüklenen veya framework tarafından yönetilen dosyalar ayrıca incelenmelidir. Karmaşıklık puanları sezgisel ölçümlerdir.",
    "Open {file} in File Explorer":"Dosya gezgininde {file} dosyasını aç","Select a file to analyze":"Analiz edilecek bir dosya seçin","No dependency data available":"Bağımlılık verisi yok","Run repository analysis to calculate file impact.":"Dosya etkisini hesaplamak için depo analizi çalıştırın.",
    "No impact detected":"Etki algılanmadı","None":"Yok","High":"Yüksek","Medium":"Orta","Low":"Düşük","High impact":"Yüksek etki","Medium impact":"Orta etki","Low impact":"Düşük etki",
    "SELECTED FILE":"SEÇİLİ DOSYA","lines of code · Impact origin":"satır kod · Etki kaynağı","Total Affected":"Toplam etkilenen","Dependent files":"Bağımlı dosyalar","Direct Impact":"Doğrudan etki","First-level dependents":"Birinci seviye bağımlılar","Indirect Impact":"Dolaylı etki","Further dependents":"Daha uzak bağımlılar","Maximum Depth":"Maksimum derinlik","Dependency steps":"Bağımlılık adımları",
    "No impact connections":"Etki bağlantısı yok","This file has no detected dependent files to visualize. Select another file to explore its impact.":"Görselleştirilecek bağımlı dosya algılanmadı. Etkisini keşfetmek için başka bir dosya seçin.",
    "Click a node to analyze its impact.":"Etkisini analiz etmek için bir düğüme tıklayın.","Reset selection":"Seçimi sıfırla","Affected Files":"Etkilenen dosyalar","Files that depend on the selected file.":"Seçili dosyaya bağımlı olan dosyalar.","Search affected files...":"Etkilenen dosyalarda ara...",
    "No dependent files found":"Bağımlı dosya bulunamadı","No other analyzed files import this file.":"Analiz edilen başka dosya bu dosyayı içe aktarmıyor.","Directly imports the selected file":"Seçili dosyayı doğrudan içe aktarır","Dependency path:":"Bağımlılık yolu:","DIRECT":"DOĞRUDAN","INDIRECT":"DOLAYLI","SELECTED":"SEÇİLDİ","DIRECT IMPACT":"DOĞRUDAN ETKİ","INDIRECT IMPACT":"DOLAYLI ETKİ",
    "Repository analysis completed":"Depo analizi tamamlandı","Local repository analysis":"Yerel depo analizi","Please sign in before selecting a repository.":"Depo seçmeden önce oturum açın.","Repository could not be saved.":"Depo kaydedilemedi.","Saved repository could not be loaded.":"Kaydedilmiş depo yüklenemedi.",
    "GitHub etkinlikleri yüklenemedi.":"GitHub etkinlikleri yüklenemedi.","An unexpected error occurred.":"Beklenmeyen bir hata oluştu.","Could not load file.":"Dosya yüklenemedi.","GitHub connection failed.":"GitHub bağlantısı başarısız.","GitHub access token not found. Please reconnect GitHub.":"GitHub erişim belirteci bulunamadı. Lütfen yeniden bağlanın.","Authentication required.":"Kimlik doğrulaması gerekli.",
    "All activity":"Tüm etkinlikler","Analysis":"Analiz","GitHub":"GitHub","Filter activity":"Etkinlikleri filtrele","Newest first":"Önce en yeni","Oldest first":"Önce en eski","Sort activity":"Etkinlikleri sırala",
    "Pushed commits":"Commit gönderildi","Created branch":"Dal oluşturuldu","Created tag":"Etiket oluşturuldu","Deleted branch":"Dal silindi","Deleted tag":"Etiket silindi","Pull request opened":"Pull request açıldı","Pull request closed":"Pull request kapatıldı","Pull request updated":"Pull request güncellendi","Issue opened":"Issue açıldı","Issue closed":"Issue kapatıldı","Issue updated":"Issue güncellendi","Commented on an issue":"Issue yorumlandı","Starred repository":"Depo yıldızlandı","Forked repository":"Depo çatallandı","Release published":"Sürüm yayınlandı","Made repository public":"Depo herkese açık yapıldı","Repository member updated":"Depo üyesi güncellendi","Repository activity":"Depo etkinliği","Repository visibility changed.":"Depo görünürlüğü değiştirildi.","Repository added to starred projects.":"Depo yıldızlanan projelere eklendi.","Repository forked.":"Depo çatallandı.","GitHub repository activity.":"GitHub depo etkinliği.","Unknown repository":"Bilinmeyen depo",
    "{count} repositories":"{count} depo","{count} files":"{count} dosya","{count} lines analyzed":"{count} satır analiz edildi","{internal} internal · {external} external":"{internal} dahili · {external} harici","{count} components detected":"{count} bileşen algılandı","{count} files with syntax errors":"Sözdizimi hatası olan {count} dosya","{count} findings":"{count} bulgu","{count} folders":"{count} klasör","{count} open tabs":"{count} açık sekme",
    "Theme":"Tema","Dark theme":"Koyu tema","Version":"Sürüm",
  },
  de: {
    "CODE INTELLIGENCE":"CODE-INTELLIGENCE","WORKSPACE":"ARBEITSBEREICH","ANALYSIS":"ANALYSE","Dashboard":"Übersicht","Architecture":"Architektur","Files":"Dateien","Code Health":"Codequalität","Impact Analysis":"Auswirkungsanalyse","Settings":"Einstellungen",
    "Current workspace":"Aktueller Arbeitsbereich","My Projects":"Meine Projekte","Search":"Suchen","Workspace overview":"ARBEITSBEREICH-ÜBERSICHT","Welcome to RepoLens":"Willkommen bei RepoLens",
    "Understand your codebase. See the structure behind your code.":"Verstehen Sie Ihre Codebasis und entdecken Sie ihre innere Struktur.","Analysis completed":"Analyse abgeschlossen","No analysis yet":"Noch keine Analyse","Awaiting analysis":"Analyse ausstehend",
    "Total Files":"Dateien gesamt","Dependencies":"Abhängigkeiten","Components":"Komponenten","Findings":"Ergebnisse","Your Repositories":"Ihre Repositories","Configure your RepoLens workspace.":"Konfigurieren Sie Ihren RepoLens-Arbeitsbereich.","repositories":"Repositories",
    "Loading repositories...":"Repositories werden geladen...","No repositories found.":"Keine Repositories gefunden.","Open on GitHub":"Auf GitHub öffnen","Private":"Privat","Public":"Öffentlich","No description provided.":"Keine Beschreibung vorhanden.","Unknown":"Unbekannt",
    "Saving...":"Wird gespeichert...","✓ Selected Repository":"✓ Repository ausgewählt","Select Repository":"Repository auswählen","Analyzing...":"Analyse läuft...","Analyze Repository":"Repository analysieren","Analysis failed":"Analyse fehlgeschlagen","ANALYSIS COMPLETED":"ANALYSE ABGESCHLOSSEN",
    "Lines":"Zeilen","Imports":"Imports","Parse Errors":"Parserfehler","No React components detected.":"Keine React-Komponenten erkannt.","Parse error":"Parserfehler","Architecture Explorer":"Architektur-Explorer",
    "Explore file dependencies and understand how your repository is connected.":"Erkunden Sie Dateiabhängigkeiten und die Verbindungen in Ihrem Repository.","Architecture not available yet":"Architektur noch nicht verfügbar",
    "Analyze a GitHub repository to visualize its file structure, dependencies and connections.":"Analysieren Sie ein GitHub-Repository, um Dateistruktur, Abhängigkeiten und Verbindungen zu visualisieren.",
    "File Explorer":"Datei-Explorer","Browse your repository and inspect source code.":"Durchsuchen Sie Ihr Repository und prüfen Sie den Quellcode.","Repository analysis required":"Repository-Analyse erforderlich",
    "Select a GitHub repository and analyze it before browsing its files. Once analysis is complete, the file tree and source viewer will appear here.":"Wählen Sie ein GitHub-Repository aus und analysieren Sie es, bevor Sie Dateien durchsuchen. Danach erscheinen hier Dateibaum und Quellcodeansicht.",
    "Checking GitHub connection...":"GitHub-Verbindung wird geprüft...","Reconnect your GitHub account from the header to continue.":"Verbinden Sie Ihr GitHub-Konto über die Kopfzeile erneut, um fortzufahren.",
    "Selected repository:":"Ausgewähltes Repository:","Analyzing repository...":"Repository wird analysiert...","Analyze selected repository":"Ausgewähltes Repository analysieren","Select a repository":"Repository auswählen",
    "Complexity, dependency, unused file, and syntax findings will appear here after repository analysis.":"Ergebnisse zu Komplexität, Abhängigkeiten, ungenutzten Dateien und Syntax erscheinen nach der Repository-Analyse hier.",
    "Discover which files may be affected when you change a file in your repository.":"Erkennen Sie, welche Dateien betroffen sein könnten, wenn Sie eine Datei ändern.","Awaiting repository analysis":"Warte auf Repository-Analyse",
    "Analyze a GitHub repository to explore its file dependencies and potential impact.":"Analysieren Sie ein GitHub-Repository, um Dateiabhängigkeiten und mögliche Auswirkungen zu erkunden.",
    "Recent Activity":"Letzte Aktivitäten","Latest GitHub and workspace events":"Neueste GitHub- und Arbeitsbereichsereignisse","Loading recent activity...":"Letzte Aktivitäten werden geladen...","View on GitHub":"Auf GitHub ansehen",
    "files":"Dateien","components":"Komponenten","No activity yet":"Noch keine Aktivitäten","Your GitHub and repository analysis activity will appear here.":"Ihre GitHub- und Analyseaktivitäten erscheinen hier.","Workspace ready":"Arbeitsbereich bereit",
    "Search repositories, files, components...":"Repositories, Dateien und Komponenten durchsuchen...","ESC":"ESC","No results found":"Keine Ergebnisse gefunden","Try another search term.":"Versuchen Sie einen anderen Suchbegriff.","Search across repositories, analyzed files and components":"Repositories, analysierte Dateien und Komponenten durchsuchen",
    "Public and private repositories from your GitHub account.":"Verwalten Sie die Repositories Ihres GitHub-Kontos.","Preferences":"Einstellungen","Account":"Konto","Application":"Anwendung","Close":"Schließen","Manage your connected account.":"Verwalten Sie Ihr verbundenes Konto.","RepoLens application information.":"Informationen zur RepoLens-Anwendung.",
    "Connected Account":"Verbundenes Konto","Your currently authenticated account.":"Ihr aktuell angemeldetes Konto.","Profile":"Profil","Email unavailable":"E-Mail nicht verfügbar","Checking...":"Wird geprüft...","Connected":"Verbunden","Not connected":"Nicht verbunden","Reconnect required":"Erneute Verbindung erforderlich",
    "GitHub Integration":"GitHub-Integration","Manage your GitHub connection from the dashboard.":"Verwalten Sie Ihre GitHub-Verbindung über die Übersicht.","Analysis Engine":"Analyse-Engine",
    "Static repository analysis for JavaScript, JSX, TypeScript and TSX projects.":"Statische Repository-Analyse für JavaScript, JSX, TypeScript, TSX, Python, Java, Go und Rust.",
    "Language":"Sprache","Preferred language":"Bevorzugte Sprache","Choose the language used across the entire RepoLens interface.":"Wählen Sie die Sprache für die gesamte RepoLens-Oberfläche.","Save language preference":"Spracheinstellung speichern",
    "Your GitHub session needs to be renewed.":"Ihre GitHub-Sitzung muss erneuert werden.","Unable to verify GitHub connection.":"GitHub-Verbindung kann nicht überprüft werden.","Connection verification failed.":"Verbindungsprüfung fehlgeschlagen.",
    "GitHub User":"GitHub-Benutzer","GitHub access token not found. Please reconnect.":"GitHub-Zugriffstoken fehlt. Bitte verbinden Sie GitHub erneut.","Unable to check GitHub connection.":"GitHub-Verbindung kann nicht geprüft werden.","GitHub connection failed.":"GitHub-Verbindung fehlgeschlagen.","Unable to disconnect GitHub.":"GitHub-Verbindung konnte nicht getrennt werden.",
    "View GitHub profile":"GitHub-Profil ansehen","Reconnect GitHub":"GitHub erneut verbinden","Disconnect GitHub":"GitHub trennen","Connecting...":"Verbindung wird hergestellt...","Retry connection":"Verbindung erneut versuchen","Connect GitHub":"GitHub verbinden",
    "Repository Explorer":"Repository-Explorer","Analyzed":"Analysiert","Folders":"Ordner","Explorer":"Explorer","Hide sidebar":"Seitenleiste ausblenden","Show sidebar":"Seitenleiste anzeigen","Find a file...":"Datei suchen...",
    "No files found.":"Keine Dateien gefunden.","Demo preview":"Demo-Vorschau","Repository loaded":"Repository geladen","Select a file to start exploring":"Wählen Sie eine Datei aus, um zu beginnen","Copied":"Kopiert","Copy":"Kopieren","Close tab":"Tab schließen",
    "Explore your codebase":"Codebasis erkunden","Select a file from the repository tree to inspect its contents. You can open multiple files and switch between tabs.":"Wählen Sie eine Datei im Repository-Baum, um ihren Inhalt anzusehen. Sie können mehrere Dateien öffnen und zwischen Tabs wechseln.",
    "Loading":"Wird geladen","folders":"Ordner","open":"offen","tab":"Tab","tabs":"Tabs","This file type cannot be previewed.":"Dieser Dateityp kann nicht angezeigt werden.","All files":"Alle Dateien","Isolated":"Isoliert","Reset":"Zurücksetzen","No files to display":"Keine Dateien zum Anzeigen",
    "No supported JavaScript, TypeScript, Python, Java or Go files were found in this repository.":"In diesem Repository wurden keine unterstützten JavaScript-, TypeScript-, Python-, Java-, Go- oder Rust-Dateien gefunden.","No matching files":"Keine passenden Dateien","Try another search or change the active filter.":"Versuchen Sie eine andere Suche oder ändern Sie den aktiven Filter.","Clear filters":"Filter löschen","Source file":"Quelldatei","Selected file":"Ausgewählte Datei","Parse errors":"Parserfehler","Used by":"Verwendet von","Detected components":"Erkannte Komponenten","File metrics":"Dateimetriken","Classes / Structs":"Klassen / Strukturen","Complexity":"Komplexität","JSX elements":"JSX-Elemente","State hooks":"State-Hooks","Classes":"Klassen","Functions":"Funktionen","File Inspector":"Datei-Inspektor",
    "Select a file in the graph to inspect its metrics, dependencies and detected components.":"Wählen Sie eine Datei im Graphen, um Metriken, Abhängigkeiten und Komponenten zu prüfen.","Select a node to explore its dependencies.":"Wählen Sie einen Knoten, um Abhängigkeiten zu erkunden.","This file does not import any analyzed local files.":"Diese Datei importiert keine analysierten lokalen Dateien.","No analyzed files import this file.":"Keine analysierte Datei importiert diese Datei.","Clear search":"Suche löschen",
    "Repository code quality and static analysis findings":"Codequalität und statische Analyseergebnisse des Repositorys","high":"hoch","medium":"mittel","info":"Info","Circular Dependencies":"Zirkuläre Abhängigkeiten","Files connected in dependency cycles":"Dateien in Abhängigkeitszyklen","Unused Files":"Ungenutzte Dateien","Files not reachable through static imports":"Über statische Imports nicht erreichbare Dateien","High Complexity":"Hohe Komplexität","Files exceeding the complexity threshold":"Dateien über dem Komplexitätsschwellenwert","Large Files":"Große Dateien","Files exceeding the line count threshold":"Dateien über dem Zeilenschwellenwert","Unresolved Imports":"Nicht aufgelöste Imports","Unresolved local dependencies":"Nicht aufgelöste lokale Abhängigkeiten","Syntax Errors":"Syntaxfehler","Files containing parser errors":"Dateien mit Parserfehlern",
    "The language parser detected a syntax error in this file.":"Der Sprachparser hat einen Syntaxfehler in dieser Datei erkannt.","Location information is unavailable.":"Positionsinformationen sind nicht verfügbar.","These files depend on each other directly or indirectly, creating a circular dependency.":"Diese Dateien hängen direkt oder indirekt voneinander ab und bilden eine zirkuläre Abhängigkeit.",
    "The import path could not be resolved among the analyzed files. This may be caused by a missing file, an incorrect module path, an unsupported extension, or an external dependency.":"Der Importpfad konnte in den analysierten Dateien nicht aufgelöst werden. Mögliche Ursachen sind fehlende Dateien, falsche Modulpfade, nicht unterstützte Erweiterungen oder externe Abhängigkeiten.",
    "No static dependency connection found":"Keine statische Abhängigkeitsverbindung gefunden",
    "No static dependency path to this file was found from the detected entry points. This does not necessarily mean the file is unused. Check for dynamic imports, framework-managed entry points, and language-specific loading mechanisms before removing it.":"Von den erkannten Einstiegspunkten wurde kein statischer Abhängigkeitspfad zu dieser Datei gefunden. Das bedeutet nicht zwingend, dass sie ungenutzt ist. Prüfen Sie dynamische Imports, Framework-Einstiegspunkte und sprachspezifische Ladeverfahren vor dem Löschen.",
    "Analysis Findings":"Analyseergebnisse","Select a finding to view its details":"Wählen Sie ein Ergebnis für Details aus","No findings detected":"Keine Ergebnisse erkannt","This result covers only the currently available static analysis checks.":"Dieses Ergebnis umfasst nur die derzeit verfügbaren statischen Prüfungen.","Finding Details":"Ergebnisdetails","Related File":"Zugehörige Datei","Description":"Beschreibung","Technical Details":"Technische Details","No finding selected":"Kein Ergebnis ausgewählt","Select a finding from the list to inspect its file path and technical explanation.":"Wählen Sie ein Ergebnis aus der Liste, um Dateipfad und technische Erklärung zu sehen.",
    "Note: Unused file detection is based on the static dependency graph. Dynamically loaded or framework-managed files should be reviewed separately. Complexity scores are heuristic measurements calculated at the file level.":"Hinweis: Die Erkennung ungenutzter Dateien basiert auf dem statischen Abhängigkeitsgraphen. Dynamisch geladene oder frameworkverwaltete Dateien sollten gesondert geprüft werden. Komplexitätswerte sind heuristische Messungen auf Dateiebene.",
    "Open {file} in File Explorer":"{file} im Datei-Explorer öffnen","Select a file to analyze":"Datei zur Analyse auswählen","No dependency data available":"Keine Abhängigkeitsdaten verfügbar","Run repository analysis to calculate file impact.":"Führen Sie eine Repository-Analyse aus, um Dateiauswirkungen zu berechnen.","No impact detected":"Keine Auswirkungen erkannt","None":"Keine","High":"Hoch","Medium":"Mittel","Low":"Niedrig","High impact":"Hohe Auswirkung","Medium impact":"Mittlere Auswirkung","Low impact":"Geringe Auswirkung","SELECTED FILE":"AUSGEWÄHLTE DATEI","lines of code · Impact origin":"Codezeilen · Ausgangspunkt","Total Affected":"Insgesamt betroffen","Dependent files":"Abhängige Dateien","Direct Impact":"Direkte Auswirkung","First-level dependents":"Direkt abhängige Dateien","Indirect Impact":"Indirekte Auswirkung","Further dependents":"Weitere Abhängigkeiten","Maximum Depth":"Maximale Tiefe","Dependency steps":"Abhängigkeitsschritte","No impact connections":"Keine Auswirkungsverbindungen","This file has no detected dependent files to visualize. Select another file to explore its impact.":"Für diese Datei wurden keine abhängigen Dateien erkannt. Wählen Sie eine andere Datei aus.","Click a node to analyze its impact.":"Klicken Sie auf einen Knoten, um dessen Auswirkung zu analysieren.","Reset selection":"Auswahl zurücksetzen","Affected Files":"Betroffene Dateien","Files that depend on the selected file.":"Dateien, die von der ausgewählten Datei abhängen.","Search affected files...":"Betroffene Dateien durchsuchen...","No dependent files found":"Keine abhängigen Dateien gefunden","No other analyzed files import this file.":"Keine andere analysierte Datei importiert diese Datei.","Directly imports the selected file":"Importiert die ausgewählte Datei direkt","Dependency path:":"Abhängigkeitspfad:","DIRECT":"DIREKT","INDIRECT":"INDIREKT","SELECTED":"AUSGEWÄHLT","DIRECT IMPACT":"DIREKTE AUSWIRKUNG","INDIRECT IMPACT":"INDIREKTE AUSWIRKUNG",
    "Repository analysis completed":"Repository-Analyse abgeschlossen","Local repository analysis":"Lokale Repository-Analyse","Please sign in before selecting a repository.":"Bitte melden Sie sich an, bevor Sie ein Repository auswählen.","Repository could not be saved.":"Repository konnte nicht gespeichert werden.","Saved repository could not be loaded.":"Gespeichertes Repository konnte nicht geladen werden.","GitHub etkinlikleri yüklenemedi.":"GitHub-Aktivitäten konnten nicht geladen werden.","An unexpected error occurred.":"Ein unerwarteter Fehler ist aufgetreten.","Could not load file.":"Datei konnte nicht geladen werden.","GitHub access token not found. Please reconnect GitHub.":"GitHub-Zugriffstoken fehlt. Bitte verbinden Sie GitHub erneut.","Authentication required.":"Authentifizierung erforderlich.",
    "{count} repositories":"{count} Repositories","{count} files":"{count} Dateien","{count} lines analyzed":"{count} Zeilen analysiert","{internal} internal · {external} external":"{internal} intern · {external} extern","{count} components detected":"{count} Komponenten erkannt","{count} files with syntax errors":"{count} Dateien mit Syntaxfehlern","{count} findings":"{count} Ergebnisse","{count} folders":"{count} Ordner","{count} open tabs":"{count} offene Tabs",
    "All activity":"Alle Aktivitäten","Analysis":"Analyse","GitHub":"GitHub","Filter activity":"Aktivitäten filtern","Newest first":"Neueste zuerst","Oldest first":"Älteste zuerst","Sort activity":"Aktivitäten sortieren","Pushed commits":"Commits übertragen","Created branch":"Branch erstellt","Created tag":"Tag erstellt","Deleted branch":"Branch gelöscht","Deleted tag":"Tag gelöscht","Pull request opened":"Pull Request eröffnet","Pull request closed":"Pull Request geschlossen","Pull request updated":"Pull Request aktualisiert","Issue opened":"Issue eröffnet","Issue closed":"Issue geschlossen","Issue updated":"Issue aktualisiert","Commented on an issue":"Issue kommentiert","Starred repository":"Repository markiert","Forked repository":"Repository geforkt","Release published":"Release veröffentlicht","Made repository public":"Repository öffentlich gemacht","Repository member updated":"Repository-Mitglied aktualisiert","Repository activity":"Repository-Aktivität","Repository visibility changed.":"Repository-Sichtbarkeit geändert.","Repository added to starred projects.":"Repository zu markierten Projekten hinzugefügt.","Repository forked.":"Repository geforkt.","GitHub repository activity.":"GitHub-Repository-Aktivität.","Unknown repository":"Unbekanntes Repository","Theme":"Design","Dark theme":"Dunkles Design","Version":"Version",
  },
  fr: {
    "CODE INTELLIGENCE":"INTELLIGENCE DU CODE","WORKSPACE":"ESPACE DE TRAVAIL","ANALYSIS":"ANALYSE","Dashboard":"Tableau de bord","Architecture":"Architecture","Files":"Fichiers","Code Health":"Qualité du code","Impact Analysis":"Analyse d'impact","Settings":"Paramètres",
    "Current workspace":"Espace de travail actuel","My Projects":"Mes projets","Search":"Rechercher","Workspace overview":"APERÇU DE L'ESPACE DE TRAVAIL","Welcome to RepoLens":"Bienvenue sur RepoLens",
    "Understand your codebase. See the structure behind your code.":"Comprenez votre base de code et découvrez sa structure.","Analysis completed":"Analyse terminée","No analysis yet":"Aucune analyse pour le moment","Awaiting analysis":"En attente d'analyse",
    "Total Files":"Total des fichiers","Dependencies":"Dépendances","Components":"Composants","Findings":"Résultats","Your Repositories":"Vos dépôts","Configure your RepoLens workspace.":"Configurez votre espace de travail RepoLens.","repositories":"dépôts",
    "Loading repositories...":"Chargement des dépôts...","No repositories found.":"Aucun dépôt trouvé.","Open on GitHub":"Ouvrir sur GitHub","Private":"Privé","Public":"Public","No description provided.":"Aucune description fournie.","Unknown":"Inconnu",
    "Saving...":"Enregistrement...","✓ Selected Repository":"✓ Dépôt sélectionné","Select Repository":"Sélectionner le dépôt","Analyzing...":"Analyse en cours...","Analyze Repository":"Analyser le dépôt","Analysis failed":"Échec de l'analyse","ANALYSIS COMPLETED":"ANALYSE TERMINÉE",
    "Lines":"Lignes","Imports":"Imports","Parse Errors":"Erreurs d'analyse syntaxique","No React components detected.":"Aucun composant React détecté.","Parse error":"Erreur d'analyse","Architecture Explorer":"Explorateur d'architecture",
    "Explore file dependencies and understand how your repository is connected.":"Explorez les dépendances des fichiers et comprenez les liens de votre dépôt.","Architecture not available yet":"Architecture pas encore disponible",
    "Analyze a GitHub repository to visualize its file structure, dependencies and connections.":"Analysez un dépôt GitHub pour visualiser sa structure, ses dépendances et ses connexions.",
    "File Explorer":"Explorateur de fichiers","Browse your repository and inspect source code.":"Parcourez votre dépôt et examinez le code source.","Repository analysis required":"Analyse du dépôt requise",
    "Select a GitHub repository and analyze it before browsing its files. Once analysis is complete, the file tree and source viewer will appear here.":"Sélectionnez un dépôt GitHub et analysez-le avant de parcourir ses fichiers. L'arborescence et le visualiseur de code apparaîtront ensuite ici.",
    "Checking GitHub connection...":"Vérification de la connexion GitHub...","Reconnect your GitHub account from the header to continue.":"Reconnectez votre compte GitHub depuis l'en-tête pour continuer.",
    "Selected repository:":"Dépôt sélectionné :","Analyzing repository...":"Analyse du dépôt...","Analyze selected repository":"Analyser le dépôt sélectionné","Select a repository":"Sélectionner un dépôt",
    "Complexity, dependency, unused file, and syntax findings will appear here after repository analysis.":"Les résultats sur la complexité, les dépendances, les fichiers inutilisés et la syntaxe apparaîtront après l'analyse du dépôt.",
    "Discover which files may be affected when you change a file in your repository.":"Découvrez quels fichiers peuvent être affectés lorsque vous modifiez un fichier de votre dépôt.","Awaiting repository analysis":"En attente de l'analyse du dépôt",
    "Analyze a GitHub repository to explore its file dependencies and potential impact.":"Analysez un dépôt GitHub pour explorer ses dépendances et ses impacts potentiels.",
    "Recent Activity":"Activité récente","Latest GitHub and workspace events":"Derniers événements GitHub et de l'espace de travail","Loading recent activity...":"Chargement de l'activité récente...","View on GitHub":"Voir sur GitHub",
    "files":"fichiers","components":"composants","No activity yet":"Aucune activité pour le moment","Your GitHub and repository analysis activity will appear here.":"Vos activités GitHub et d'analyse du dépôt apparaîtront ici.","Workspace ready":"Espace de travail prêt",
    "Search repositories, files, components...":"Rechercher des dépôts, fichiers et composants...","ESC":"Échap","No results found":"Aucun résultat trouvé","Try another search term.":"Essayez un autre terme de recherche.","Search across repositories, analyzed files and components":"Rechercher dans les dépôts, fichiers analysés et composants",
    "Public and private repositories from your GitHub account.":"Gérez les dépôts associés à votre compte GitHub.","Preferences":"Préférences","Account":"Compte","Application":"Application","Close":"Fermer","Manage your connected account.":"Gérez votre compte connecté.","RepoLens application information.":"Informations sur l'application RepoLens.",
    "Connected Account":"Compte connecté","Your currently authenticated account.":"Votre compte actuellement authentifié.","Profile":"Profil","Email unavailable":"E-mail indisponible","Checking...":"Vérification...","Connected":"Connecté","Not connected":"Non connecté","Reconnect required":"Reconnexion requise",
    "GitHub Integration":"Intégration GitHub","Manage your GitHub connection from the dashboard.":"Gérez votre connexion GitHub depuis le tableau de bord.","Analysis Engine":"Moteur d'analyse",
    "Static repository analysis for JavaScript, JSX, TypeScript and TSX projects.":"Analyse statique des dépôts JavaScript, JSX, TypeScript, TSX, Python, Java, Go et Rust.",
    "Language":"Langue","Preferred language":"Langue préférée","Choose the language used across the entire RepoLens interface.":"Choisissez la langue utilisée dans toute l'interface RepoLens.","Save language preference":"Enregistrer la langue",
    "Your GitHub session needs to be renewed.":"Votre session GitHub doit être renouvelée.","Unable to verify GitHub connection.":"Impossible de vérifier la connexion GitHub.","Connection verification failed.":"Échec de la vérification de la connexion.",
    "GitHub User":"Utilisateur GitHub","GitHub access token not found. Please reconnect.":"Jeton d'accès GitHub introuvable. Veuillez vous reconnecter.","Unable to check GitHub connection.":"Impossible de vérifier la connexion GitHub.","GitHub connection failed.":"La connexion GitHub a échoué.","Unable to disconnect GitHub.":"Impossible de déconnecter GitHub.",
    "View GitHub profile":"Voir le profil GitHub","Reconnect GitHub":"Reconnecter GitHub","Disconnect GitHub":"Déconnecter GitHub","Connecting...":"Connexion...","Retry connection":"Réessayer la connexion","Connect GitHub":"Connecter GitHub",
    "Repository Explorer":"Explorateur de dépôt","Analyzed":"Analysé","Folders":"Dossiers","Explorer":"Explorateur","Hide sidebar":"Masquer la barre latérale","Show sidebar":"Afficher la barre latérale","Find a file...":"Rechercher un fichier...",
    "No files found.":"Aucun fichier trouvé.","Demo preview":"Aperçu de démonstration","Repository loaded":"Dépôt chargé","Select a file to start exploring":"Sélectionnez un fichier pour commencer","Copied":"Copié","Copy":"Copier","Close tab":"Fermer l'onglet",
    "Explore your codebase":"Explorer votre base de code","Select a file from the repository tree to inspect its contents. You can open multiple files and switch between tabs.":"Sélectionnez un fichier dans l'arborescence pour consulter son contenu. Vous pouvez ouvrir plusieurs fichiers et passer d'un onglet à l'autre.",
    "Loading":"Chargement","folders":"dossiers","open":"ouverts","tab":"onglet","tabs":"onglets","This file type cannot be previewed.":"Ce type de fichier ne peut pas être prévisualisé.",
    "All files":"Tous les fichiers","Isolated":"Isolés","Reset":"Réinitialiser","No files to display":"Aucun fichier à afficher",
    "No supported JavaScript, TypeScript, Python, Java or Go files were found in this repository.":"Aucun fichier JavaScript, TypeScript, Python, Java, Go ou Rust pris en charge n'a été trouvé dans ce dépôt.",
    "No matching files":"Aucun fichier correspondant","Try another search or change the active filter.":"Essayez une autre recherche ou modifiez le filtre actif.","Clear filters":"Effacer les filtres","Source file":"Fichier source","Selected file":"Fichier sélectionné",
    "Parse errors":"Erreurs d'analyse","Used by":"Utilisé par","Detected components":"Composants détectés","File metrics":"Mesures du fichier","Classes / Structs":"Classes / structures","Complexity":"Complexité","JSX elements":"Éléments JSX","State hooks":"Hooks d'état","Classes":"Classes","Functions":"Fonctions","File Inspector":"Inspecteur de fichier",
    "Select a file in the graph to inspect its metrics, dependencies and detected components.":"Sélectionnez un fichier dans le graphe pour examiner ses mesures, dépendances et composants.","Select a node to explore its dependencies.":"Sélectionnez un nœud pour explorer ses dépendances.","This file does not import any analyzed local files.":"Ce fichier n'importe aucun fichier local analysé.","No analyzed files import this file.":"Aucun fichier analysé n'importe ce fichier.","Clear search":"Effacer la recherche",
    "Repository code quality and static analysis findings":"Qualité du code et résultats de l'analyse statique du dépôt","high":"élevé","medium":"moyen","info":"info","Circular Dependencies":"Dépendances circulaires","Files connected in dependency cycles":"Fichiers liés par des cycles de dépendances","Unused Files":"Fichiers inutilisés","Files not reachable through static imports":"Fichiers inaccessibles via les imports statiques","High Complexity":"Complexité élevée","Files exceeding the complexity threshold":"Fichiers dépassant le seuil de complexité","Large Files":"Fichiers volumineux","Files exceeding the line count threshold":"Fichiers dépassant le seuil de lignes","Unresolved Imports":"Imports non résolus","Unresolved local dependencies":"Dépendances locales non résolues","Syntax Errors":"Erreurs de syntaxe","Files containing parser errors":"Fichiers contenant des erreurs de parsing",
    "The language parser detected a syntax error in this file.":"L'analyseur de langage a détecté une erreur de syntaxe dans ce fichier.","Location information is unavailable.":"Les informations de position ne sont pas disponibles.","These files depend on each other directly or indirectly, creating a circular dependency.":"Ces fichiers dépendent les uns des autres directement ou indirectement, créant une dépendance circulaire.",
    "The import path could not be resolved among the analyzed files. This may be caused by a missing file, an incorrect module path, an unsupported extension, or an external dependency.":"Le chemin d'import ne peut pas être résolu parmi les fichiers analysés. Cela peut être dû à un fichier manquant, un chemin de module incorrect, une extension non prise en charge ou une dépendance externe.",
    "No static dependency connection found":"Aucune connexion de dépendance statique trouvée","No static dependency path to this file was found from the detected entry points. This does not necessarily mean the file is unused. Check for dynamic imports, framework-managed entry points, and language-specific loading mechanisms before removing it.":"Aucun chemin de dépendance statique vers ce fichier n'a été trouvé depuis les points d'entrée détectés. Cela ne signifie pas nécessairement qu'il est inutilisé. Vérifiez les imports dynamiques, les points d'entrée gérés par le framework et les mécanismes propres au langage avant de le supprimer.",
    "Analysis Findings":"Résultats de l'analyse","Select a finding to view its details":"Sélectionnez un résultat pour afficher ses détails","No findings detected":"Aucun résultat détecté","This result covers only the currently available static analysis checks.":"Ce résultat couvre uniquement les vérifications d'analyse statique actuellement disponibles.","Finding Details":"Détails du résultat","Related File":"Fichier associé","Description":"Description","Technical Details":"Détails techniques","No finding selected":"Aucun résultat sélectionné","Select a finding from the list to inspect its file path and technical explanation.":"Sélectionnez un résultat dans la liste pour examiner son chemin et son explication technique.",
    "Note: Unused file detection is based on the static dependency graph. Dynamically loaded or framework-managed files should be reviewed separately. Complexity scores are heuristic measurements calculated at the file level.":"Remarque : la détection des fichiers inutilisés repose sur le graphe de dépendances statiques. Les fichiers chargés dynamiquement ou gérés par un framework doivent être examinés séparément. Les scores de complexité sont des mesures heuristiques au niveau du fichier.",
    "Open {file} in File Explorer":"Ouvrir {file} dans l'explorateur de fichiers","Select a file to analyze":"Sélectionnez un fichier à analyser","No dependency data available":"Aucune donnée de dépendance disponible","Run repository analysis to calculate file impact.":"Lancez l'analyse du dépôt pour calculer l'impact des fichiers.","No impact detected":"Aucun impact détecté","None":"Aucun","High":"Élevé","Medium":"Moyen","Low":"Faible","High impact":"Impact élevé","Medium impact":"Impact moyen","Low impact":"Impact faible","SELECTED FILE":"FICHIER SÉLECTIONNÉ","lines of code · Impact origin":"lignes de code · Origine de l'impact","Total Affected":"Total affecté","Dependent files":"Fichiers dépendants","Direct Impact":"Impact direct","First-level dependents":"Dépendances de premier niveau","Indirect Impact":"Impact indirect","Further dependents":"Dépendances indirectes","Maximum Depth":"Profondeur maximale","Dependency steps":"Niveaux de dépendance","No impact connections":"Aucune connexion d'impact","This file has no detected dependent files to visualize. Select another file to explore its impact.":"Aucun fichier dépendant n'a été détecté pour cette visualisation. Sélectionnez un autre fichier.","Click a node to analyze its impact.":"Cliquez sur un nœud pour analyser son impact.","Reset selection":"Réinitialiser la sélection","Affected Files":"Fichiers affectés","Files that depend on the selected file.":"Fichiers qui dépendent du fichier sélectionné.","Search affected files...":"Rechercher parmi les fichiers affectés...","No dependent files found":"Aucun fichier dépendant trouvé","No other analyzed files import this file.":"Aucun autre fichier analysé n'importe ce fichier.","Directly imports the selected file":"Importe directement le fichier sélectionné","Dependency path:":"Chemin de dépendance :","DIRECT":"DIRECT","INDIRECT":"INDIRECT","SELECTED":"SÉLECTIONNÉ","DIRECT IMPACT":"IMPACT DIRECT","INDIRECT IMPACT":"IMPACT INDIRECT",
    "Repository analysis completed":"Analyse du dépôt terminée","Local repository analysis":"Analyse locale du dépôt","Please sign in before selecting a repository.":"Connectez-vous avant de sélectionner un dépôt.","Repository could not be saved.":"Le dépôt n'a pas pu être enregistré.","Saved repository could not be loaded.":"Le dépôt enregistré n'a pas pu être chargé.","GitHub etkinlikleri yüklenemedi.":"Impossible de charger l'activité GitHub.","An unexpected error occurred.":"Une erreur inattendue s'est produite.","Could not load file.":"Impossible de charger le fichier.","GitHub access token not found. Please reconnect GitHub.":"Jeton d'accès GitHub introuvable. Veuillez vous reconnecter.","Authentication required.":"Authentification requise.",
    "{count} repositories":"{count} dépôts","{count} files":"{count} fichiers","{count} lines analyzed":"{count} lignes analysées","{internal} internal · {external} external":"{internal} internes · {external} externes","{count} components detected":"{count} composants détectés","{count} files with syntax errors":"{count} fichiers avec des erreurs de syntaxe","{count} findings":"{count} résultats","{count} folders":"{count} dossiers","{count} open tabs":"{count} onglets ouverts",
    "All activity":"Toute l'activité","Analysis":"Analyse","GitHub":"GitHub","Filter activity":"Filtrer l'activité","Newest first":"Plus récent d'abord","Oldest first":"Plus ancien d'abord","Sort activity":"Trier l'activité","Pushed commits":"Commits envoyés","Created branch":"Branche créée","Created tag":"Tag créé","Deleted branch":"Branche supprimée","Deleted tag":"Tag supprimé","Pull request opened":"Pull request ouverte","Pull request closed":"Pull request fermée","Pull request updated":"Pull request mise à jour","Issue opened":"Issue ouverte","Issue closed":"Issue fermée","Issue updated":"Issue mise à jour","Commented on an issue":"Commentaire sur une issue","Starred repository":"Dépôt ajouté aux favoris","Forked repository":"Dépôt forké","Release published":"Version publiée","Made repository public":"Dépôt rendu public","Repository member updated":"Membre du dépôt mis à jour","Repository activity":"Activité du dépôt","Repository visibility changed.":"Visibilité du dépôt modifiée.","Repository added to starred projects.":"Dépôt ajouté aux projets favoris.","Repository forked.":"Dépôt forké.","GitHub repository activity.":"Activité du dépôt GitHub.","Unknown repository":"Dépôt inconnu","Theme":"Thème","Dark theme":"Thème sombre","Version":"Version",
  },
};


const extraTranslations: Record<Exclude<Locale, "en">, Record<string, string>> = {
  tr: {
    "Repository": "Depo",
    "Component": "Bileşen",
    "Guest Preview · Example Project": "Misafir önizlemesi · Örnek proje",
    "Explorer": "Gezgin",
    "No files found.": "Dosya bulunamadı.",
    "Loading {file}": "{file} yükleniyor",
    "Copy file contents": "Dosya içeriğini kopyala",
    "File": "Dosya",
    "Analyzed Files": "Analiz edilen dosyalar",
    "Status": "Durum",
    "Parsed": "Ayrıştırıldı",
    "Branch": "Dal",
    "Showing": "Gösterilen",
    "outgoing": "giden",
    "incoming": "gelen",
    "Explore files and their dependencies.": "Dosyaları ve bağımlılıklarını keşfedin.",
    "Try again": "Tekrar dene",
    "No activity matches the selected filter.": "Seçili filtreyle eşleşen etkinlik yok.",
    "Built for developers.": "Geliştiriciler için tasarlandı.",
    "Visual Impact Map": "Görsel etki haritası",
    "Explore how changes propagate through your codebase.": "Değişikliklerin kod tabanınızda nasıl yayıldığını keşfedin.",
    "Selected": "Seçildi",
    "Direct": "Doğrudan",
    "Indirect": "Dolaylı",
    "Directly imports the selected file": "Seçili dosyayı doğrudan içe aktarır",
    "{count} dependency steps away": "{count} bağımlılık adımı uzakta",
    "Line {line}": "{line}. satır",
    "Line {line}, column {column}": "{line}. satır, {column}. sütun",
    "{count}-file dependency cycle": "{count} dosyalı bağımlılık döngüsü",
    "Complexity score: {count}": "Karmaşıklık puanı: {count}",
    "The file has a control flow complexity score of {score}. This value meets or exceeds the configured threshold of {threshold}.": "Dosyanın kontrol akışı karmaşıklık puanı {score}. Bu değer, yapılandırılmış {threshold} eşiğine eşit veya daha yüksek.",
    "{count} lines": "{count} satır",
    "This file exceeds the configured review threshold of {threshold} lines. Consider splitting it into smaller modules.": "Bu dosya yapılandırılmış {threshold} satırlık inceleme eşiğini aşıyor. Daha küçük modüllere ayırmayı değerlendirin.",
    "Changing this file may affect {count} other {files}.": "Bu dosyada yapılacak değişiklik {count} başka {files} etkileyebilir.",
    "file": "dosyayı",
    "connections": "bağlantı",
    "About": "Hakkında",
    "Files": "Dosyalar",
    "GitHub profile": "GitHub profili",
    "Your GitHub session needs to be renewed.": "GitHub oturumunuzun yenilenmesi gerekiyor.",
    "Unable to verify GitHub connection.": "GitHub bağlantısı doğrulanamadı.",
    "Connection verification failed.": "Bağlantı doğrulaması başarısız.",
    "Unable to check GitHub connection.": "GitHub bağlantısı kontrol edilemedi.",
    "Unable to disconnect GitHub.": "GitHub bağlantısı kesilemedi.",
    "Unable to load GitHub activity.": "GitHub etkinlikleri yüklenemedi.",
    "Invalid repository selection.": "Geçersiz depo seçimi.",
    "Could not fetch repository tree.": "Depo dosya ağacı alınamadı.",
    "Could not resolve repository commit.": "Depo commit bilgisi çözümlenemedi.",
    "Repository exceeds the 5 MB analysis limit.": "Depo 5 MB analiz sınırını aşıyor.",
    "Repository tree is too large for this analysis.": "Depo ağacı bu analiz için çok büyük.",
    "Repository analysis failed.": "Depo analizi başarısız oldu.",
    "GitHub request timed out. Please try again.": "GitHub isteği zaman aşımına uğradı. Lütfen tekrar deneyin.",
    "Authentication required.": "Kimlik doğrulaması gerekli.",
    "A GitHub request failed during repository analysis.": "Depo analizi sırasında GitHub isteği başarısız oldu.",
    "Could not fetch recent GitHub activity.": "Son GitHub etkinlikleri alınamadı.",
    "Code Intelligence Platform": "Kod Zeka Platformu",
    "Search": "Ara",
    "Search repositories, files, components...": "Depolarda, dosyalarda ve bileşenlerde ara...",
  },
  de: {
    "Repository": "Repository",
    "File": "Datei",
    "Component": "Komponente",
    "Guest Preview · Example Project": "Gastvorschau · Beispielprojekt",
    "Explorer": "Explorer",
    "No files found.": "Keine Dateien gefunden.",
    "Loading {file}": "{file} wird geladen",
    "Copy file contents": "Dateiinhalt kopieren",
    "Analyzed Files": "Analysierte Dateien",
    "Status": "Status",
    "Parsed": "Analysiert",
    "Branch": "Branch",
    "Showing": "Angezeigt",
    "connections": "Verbindungen",
    "outgoing": "ausgehend",
    "incoming": "eingehend",
    "Explore files and their dependencies.": "Dateien und ihre Abhängigkeiten erkunden.",
    "Try again": "Erneut versuchen",
    "No activity matches the selected filter.": "Keine Aktivitäten entsprechen dem ausgewählten Filter.",
    "Built for developers.": "Für Entwickler entwickelt.",
    "Visual Impact Map": "Visuelle Auswirkungsübersicht",
    "Explore how changes propagate through your codebase.": "Erkunden Sie, wie sich Änderungen durch Ihre Codebasis ausbreiten.",
    "Selected": "Ausgewählt",
    "Direct": "Direkt",
    "Indirect": "Indirekt",
    "Directly imports the selected file": "Importiert die ausgewählte Datei direkt",
    "{count} dependency steps away": "{count} Abhängigkeitsschritte entfernt",
    "Line {line}": "Zeile {line}",
    "Line {line}, column {column}": "Zeile {line}, Spalte {column}",
    "{count}-file dependency cycle": "Abhängigkeitszyklus mit {count} Dateien",
    "Complexity score: {count}": "Komplexitätswert: {count}",
    "The file has a control flow complexity score of {score}. This value meets or exceeds the configured threshold of {threshold}.": "Die Datei hat einen Kontrollfluss-Komplexitätswert von {score}. Dieser erreicht oder überschreitet den konfigurierten Schwellenwert von {threshold}.",
    "{count} lines": "{count} Zeilen",
    "This file exceeds the configured review threshold of {threshold} lines. Consider splitting it into smaller modules.": "Diese Datei überschreitet den konfigurierten Prüfschwellenwert von {threshold} Zeilen. Teilen Sie sie gegebenenfalls in kleinere Module auf.",
    "Changing this file may affect {count} other {files}.": "Eine Änderung dieser Datei kann {count} weitere {files} betreffen.",
    "file": "Datei",
    "About": "Über",
    "Files": "Dateien",
    "GitHub profile": "GitHub-Profil",
    "Your GitHub session needs to be renewed.": "Ihre GitHub-Sitzung muss erneuert werden.",
    "Unable to verify GitHub connection.": "GitHub-Verbindung kann nicht überprüft werden.",
    "Connection verification failed.": "Verbindungsprüfung fehlgeschlagen.",
    "Unable to check GitHub connection.": "GitHub-Verbindung kann nicht geprüft werden.",
    "Unable to disconnect GitHub.": "GitHub-Verbindung konnte nicht getrennt werden.",
    "Unable to load GitHub activity.": "GitHub-Aktivitäten konnten nicht geladen werden.",
    "Invalid repository selection.": "Ungültige Repository-Auswahl.",
    "Could not fetch repository tree.": "Repository-Dateibaum konnte nicht abgerufen werden.",
    "Could not resolve repository commit.": "Repository-Commit konnte nicht aufgelöst werden.",
    "Repository exceeds the 5 MB analysis limit.": "Das Repository überschreitet das Analyse-Limit von 5 MB.",
    "Repository tree is too large for this analysis.": "Der Repository-Baum ist für diese Analyse zu groß.",
    "Repository analysis failed.": "Repository-Analyse fehlgeschlagen.",
    "GitHub request timed out. Please try again.": "Zeitüberschreitung bei der GitHub-Anfrage. Bitte versuchen Sie es erneut.",
    "Authentication required.": "Authentifizierung erforderlich.",
    "A GitHub request failed during repository analysis.": "Während der Repository-Analyse ist eine GitHub-Anfrage fehlgeschlagen.",
    "Could not fetch recent GitHub activity.": "Aktuelle GitHub-Aktivitäten konnten nicht abgerufen werden.",
    "Code Intelligence Platform": "Code-Intelligence-Plattform",
    "Search": "Suchen",
    "Search repositories, files, components...": "Repositories, Dateien und Komponenten durchsuchen...",
  },
  fr: {
    "Repository": "Dépôt",
    "File": "Fichier",
    "Component": "Composant",
    "Guest Preview · Example Project": "Aperçu invité · Projet exemple",
    "Explorer": "Explorateur",
    "No files found.": "Aucun fichier trouvé.",
    "Loading {file}": "Chargement de {file}",
    "Copy file contents": "Copier le contenu du fichier",
    "Analyzed Files": "Fichiers analysés",
    "Status": "Statut",
    "Parsed": "Analysé",
    "Branch": "Branche",
    "Showing": "Affichage",
    "connections": "connexions",
    "outgoing": "sortantes",
    "incoming": "entrantes",
    "Explore files and their dependencies.": "Explorez les fichiers et leurs dépendances.",
    "Try again": "Réessayer",
    "No activity matches the selected filter.": "Aucune activité ne correspond au filtre sélectionné.",
    "Built for developers.": "Conçu pour les développeurs.",
    "Visual Impact Map": "Carte d'impact visuelle",
    "Explore how changes propagate through your codebase.": "Explorez la propagation des changements dans votre base de code.",
    "Selected": "Sélectionné",
    "Direct": "Direct",
    "Indirect": "Indirect",
    "Directly imports the selected file": "Importe directement le fichier sélectionné",
    "{count} dependency steps away": "À {count} étapes de dépendance",
    "Line {line}": "Ligne {line}",
    "Line {line}, column {column}": "Ligne {line}, colonne {column}",
    "{count}-file dependency cycle": "Cycle de dépendance de {count} fichiers",
    "Complexity score: {count}": "Score de complexité : {count}",
    "The file has a control flow complexity score of {score}. This value meets or exceeds the configured threshold of {threshold}.": "Le fichier présente un score de complexité du flux de contrôle de {score}. Cette valeur atteint ou dépasse le seuil configuré de {threshold}.",
    "{count} lines": "{count} lignes",
    "This file exceeds the configured review threshold of {threshold} lines. Consider splitting it into smaller modules.": "Ce fichier dépasse le seuil de revue configuré de {threshold} lignes. Envisagez de le diviser en modules plus petits.",
    "Changing this file may affect {count} other {files}.": "La modification de ce fichier peut affecter {count} autres {files}.",
    "file": "fichier",
    "About": "À propos",
    "Files": "Fichiers",
    "GitHub profile": "Profil GitHub",
    "Your GitHub session needs to be renewed.": "Votre session GitHub doit être renouvelée.",
    "Unable to verify GitHub connection.": "Impossible de vérifier la connexion GitHub.",
    "Connection verification failed.": "Échec de la vérification de la connexion.",
    "Unable to check GitHub connection.": "Impossible de vérifier la connexion GitHub.",
    "Unable to disconnect GitHub.": "Impossible de déconnecter GitHub.",
    "Unable to load GitHub activity.": "Impossible de charger l'activité GitHub.",
    "Invalid repository selection.": "Sélection de dépôt invalide.",
    "Could not fetch repository tree.": "Impossible de récupérer l'arborescence du dépôt.",
    "Could not resolve repository commit.": "Impossible de résoudre le commit du dépôt.",
    "Repository exceeds the 5 MB analysis limit.": "Le dépôt dépasse la limite d'analyse de 5 Mo.",
    "Repository tree is too large for this analysis.": "L'arborescence du dépôt est trop volumineuse pour cette analyse.",
    "Repository analysis failed.": "L'analyse du dépôt a échoué.",
    "GitHub request timed out. Please try again.": "La requête GitHub a expiré. Veuillez réessayer.",
    "Authentication required.": "Authentification requise.",
    "A GitHub request failed during repository analysis.": "Une requête GitHub a échoué pendant l'analyse du dépôt.",
    "Could not fetch recent GitHub activity.": "Impossible de récupérer l'activité GitHub récente.",
    "Code Intelligence Platform": "Plateforme d'intelligence du code",
    "Search": "Rechercher",
    "Search repositories, files, components...": "Rechercher des dépôts, fichiers et composants...",
  },
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
  formatDate: (value: string | number | Date, options?: Intl.DateTimeFormatOptions) => string;
  formatDateTime: (value: string | number | Date) => string;
  formatNumber: (value: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === "en" || stored === "tr" || stored === "de" || stored === "fr") {
        setLocaleState(stored);
      }
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    if (ready) window.localStorage.setItem(storageKey, locale);
  }, [locale, ready]);

  const setLocale = useCallback((nextLocale: Locale) => setLocaleState(nextLocale), []);
  const t = useCallback((key: string, values?: Record<string, string | number>) => {
    let output = locale === "en" ? key : translations[locale][key] ?? extraTranslations[locale][key] ?? key;
    if (values) {
      for (const [name, value] of Object.entries(values)) {
        output = output.replaceAll("{" + name + "}", String(value));
      }
    }
    return output;
  }, [locale]);

  const intlLocale = locale === "tr" ? "tr-TR" : locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : "en-US";
  const formatDate = useCallback((value: string | number | Date, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) =>
    new Intl.DateTimeFormat(intlLocale, options).format(new Date(value)), [intlLocale]);
  const formatDateTime = useCallback((value: string | number | Date) =>
    new Intl.DateTimeFormat(intlLocale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)), [intlLocale]);
  const formatNumber = useCallback((value: number) => new Intl.NumberFormat(intlLocale).format(value), [intlLocale]);

  const contextValue = useMemo(() => ({
    locale, setLocale, t, formatDate, formatDateTime, formatNumber
  }), [locale, setLocale, t, formatDate, formatDateTime, formatNumber]);

  return <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used within I18nProvider.");
  return context;
}
