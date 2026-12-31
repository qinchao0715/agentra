# 部署打包

## 1. Desktop build

```bash
npm run build
```

## 2. Windows

```bash
npm run build:win
```

输出：

- NSIS setup
- portable/dir
- executableName agentra
- productName Agentra

## 3. macOS

```bash
npm run build:mac
```

## 4. Linux

```bash
npm run build:linux
```

## 5. Icons

```text
resources/icon.png
build/icon.png
build/icon.ico
build/icon.icns
```

## 6. Service

```bash
npm --prefix service run build
```

## 7. Mobile

```bash
cd mobile
npm start
npm run android
npm run ios
npm run web
```
