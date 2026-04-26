# Test Fixtures

このディレクトリには、テストで使用するファイルを配置します。

## 必要なファイル

### 画像ファイル
- `test-image.jpg` - 標準的なテスト用画像（1MB以下）
- `test-image-1.jpg` - 複数アップロードテスト用画像1
- `test-image-2.jpg` - 複数アップロードテスト用画像2
- `large-image.jpg` - 10MBを超える大きな画像（サイズ制限テスト用）

### その他のファイル
- `test-document.pdf` - サポートされていないファイル形式のテスト用

## ファイルの準備方法

```bash
# 標準的なテスト画像を作成（ImageMagickを使用）
convert -size 800x600 xc:blue test-image.jpg
convert -size 800x600 xc:red test-image-1.jpg
convert -size 800x600 xc:green test-image-2.jpg

# 大きな画像を作成（11MB）
convert -size 4000x3000 xc:blue large-image.jpg

# PDFファイルを作成
echo "Test PDF" > test-document.pdf
```

または、実際の画像ファイルを配置してください。
