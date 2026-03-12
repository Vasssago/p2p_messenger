# Установка и сборка (Windows)

## 1. Что нужно установить заранее

1. Windows 10/11 x64.
2. Node.js LTS (рекомендуется 20+).
3. Rust toolchain (stable) через rustup.
4. Microsoft C++ Build Tools + Windows SDK.
5. WebView2 Runtime (обычно уже установлен в Windows 11).

## 2. Установка зависимостей проекта

Откройте терминал в корне проекта и выполните:

```powershell
npm install
```

Проверка Rust:

```powershell
cargo --version
```

## 3. Запуск в режиме разработки

```powershell
npm run tauri:dev
```

## 4. Сборка приложения

### Вариант A: установщик EXE (NSIS)

Это основной вариант распространения приложения.

```powershell
npm run tauri:build:installer
```

Готовый файл ищите в папке:

- src-tauri/target/release/bundle/nsis/

### Вариант B: один EXE файл (portable, без установщика)

Если нужен именно один исполняемый файл:

```powershell
npm run tauri:build:portable
```

Эта команда запускает прямую release-сборку Rust/Tauri (без NSIS/MSI bundling).

Готовый файл:

- src-tauri/target/release/p2p_messenger.exe

Если release-сборка блокируется политикой Windows (ошибка `os error 4551`), используйте fallback:

```powershell
npm run tauri:build:portable:debug
```

Файл в этом случае будет здесь:

- src-tauri/target/debug/p2p_messenger.exe

## 5. Что выбрать

1. Нужен установщик для пользователей: используйте вариант A.
2. Нужен один exe без установщика: используйте вариант B.

## 6. Важно про updater (pubkey)

Если включить updater для release, нужно добавить публичный ключ в конфиг updater.
Без этого release-приложение может завершаться с ошибкой инициализации updater.

Файл конфигурации:

- src-tauri/tauri.conf.json

Минимум, что нужно сделать для полноценного auto-update:

1. Сгенерировать ключ подписи Tauri.
2. Добавить public key в plugins.updater.pubkey.
3. Для CI/сборки задать переменные приватного ключа подписи.

## 7. Быстрые команды

```powershell
npm run test:run
npm run build
npm run tauri:dev
npm run tauri:build:portable:debug
npm run tauri:build:installer
npm run tauri:build:portable
```
