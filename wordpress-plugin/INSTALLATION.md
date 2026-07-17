# WordPress Eklentisi Kurulum Rehberi

## Yöntem 1: ZIP Dosyası Olarak Yükleme (Önerilen)

1. `chatflow-widget` klasörünü ZIP olarak sıkıştırın
2. WordPress admin paneline giriş yapın
3. **Eklentiler > Yeni Ekle** sayfasına gidin
4. **Eklenti Yükle** butonuna tıklayın
5. ZIP dosyasını seçin ve **Şimdi Yükle** butonuna tıklayın
6. Yükleme tamamlandıktan sonra **Eklentiyi Etkinleştir** butonuna tıklayın

## Yöntem 2: FTP ile Yükleme

1. `chatflow-widget` klasörünü bilgisayarınıza indirin
2. FTP istemcinizi kullanarak WordPress sunucunuza bağlanın
3. `wp-content/plugins/` dizinine gidin
4. `chatflow-widget` klasörünü buraya yükleyin
5. WordPress admin panelinde **Eklentiler** sayfasına gidin
6. **ChatFlow Widget** eklentisini bulun ve **Etkinleştir** butonuna tıklayın

## Yöntem 3: WordPress CLI ile Kurulum

```bash
wp plugin install /path/to/chatflow-widget.zip --activate
```

## İlk Kurulum Sonrası

1. **Ayarlar > ChatFlow** sayfasına gidin
2. ChatFlow dashboard'unuzdan aldığınız **Chatbot ID**'yi girin
3. **Widget'ı Etkinleştir** seçeneğini işaretleyin
4. **Ayarları Kaydet** butonuna tıklayın
5. Widget sitenizde otomatik olarak görünecektir!

## Chatbot ID Nasıl Bulunur?

1. ChatFlow dashboard'unuza giriş yapın: `https://your-app.com/dashboard/chatbots`
2. Widget'ı eklemek istediğiniz chatbot'un yanındaki **Settings** butonuna tıklayın
3. **Widget** sekmesine gidin
4. Chatbot ID'yi kopyalayın (örnek: `cmhpc3ehw00052u1rjbyfdqdq`)

## Sorun Giderme

### Widget görünmüyor

- Chatbot ID'nin doğru girildiğinden emin olun
- Widget'ın etkinleştirildiğini kontrol edin
- Tarayıcı konsolunu kontrol edin (F12 > Console)
- API URL'in doğru olduğundan emin olun

### Eklenti etkinleştirilemiyor

- PHP versiyonunuzun 7.4 veya üzeri olduğundan emin olun
- WordPress versiyonunuzun 5.0 veya üzeri olduğundan emin olun
- Eklenti dosyalarının tam olarak yüklendiğinden emin olun

## Güncelleme

Eklentiyi güncellemek için:

1. Eski eklentiyi devre dışı bırakın
2. Yeni versiyonu yükleyin
3. Eklentiyi tekrar etkinleştirin
4. Ayarlarınız korunacaktır


