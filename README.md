# P2P Messenger

![Build Sign Release](https://github.com/Vasssago/p2p_messenger/actions/workflows/build-sign-release.yml/badge.svg)
![License](https://img.shields.io/github/license/Vasssago/p2p_messenger)
![Latest Release](https://img.shields.io/github/v/release/Vasssago/p2p_messenger?sort=semver)

Децентрализованный desktop-мессенджер на Tauri + React + TypeScript.

Проект ориентирован на приватное общение без центрального сервера: WebRTC P2P, E2EE, локальная история, отправка файлов и готовый CI/CD pipeline с подписью EXE.

## Основные возможности

- P2P-модель без центрального сервера
- End-to-End шифрование сообщений
- Invite link + QR для подключения
- 1:1 и групповые чаты (ограничение: до 3 участников)
- Типы сообщений: текст, изображения, файлы, аудио
- Статусы сообщений: sent, delivered, read
- Реакции, редактирование и удаление сообщений
- Индикатор печати
- Chunk-based передача файлов с прогрессом (до 30 MB)
- Локальная encrypted-история в IndexedDB
- Lazy loading истории чата
- Уведомления и звук
- Tray + работа в фоне (Tauri)

## Стек

- Frontend: React, TypeScript, Redux Toolkit, Vite
- Desktop: Tauri (Rust)
- Crypto: tweetnacl
- Networking: WebRTC (manual signaling через invite)
- Тесты: Vitest

## Быстрый старт (локально)

1. Установите зависимости:

  npm install

2. Запустите desktop-приложение в dev режиме:

  npm run tauri:dev

3. Запустите тесты:

  npm run test:run

## Сборка

Полная инструкция по установке и сборке для Windows: [INSTALL.md](INSTALL.md)

Ключевые команды:

- Frontend build: npm run build
- Installer (NSIS): npm run tauri:build:installer
- Portable EXE (release): npm run tauri:build:portable
- Portable EXE (fallback debug): npm run tauri:build:portable:debug

## GitHub Release Pipeline

В проекте настроен workflow Build -> Sign EXE -> Release:

- Workflow файл: [.github/workflows/build-sign-release.yml](.github/workflows/build-sign-release.yml)
- Подробная настройка подписи: [SIGNING_PIPELINE.md](SIGNING_PIPELINE.md)

Pipeline запускается автоматически при push тега вида vX.Y.Z.

## Структура проекта

- Frontend app: [src](src)
- Tauri backend: [src-tauri](src-tauri)
- Установка и сборка: [INSTALL.md](INSTALL.md)
- Подпись и релизы: [SIGNING_PIPELINE.md](SIGNING_PIPELINE.md)

## Важные заметки

- Для release auto-update настройте updater endpoint и pubkey в [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json)
- Если на локальной машине блокируется release build с ошибкой os error 4551, используйте portable debug сборку
