# Miraj Gajera Portfolio

Personal portfolio built with Next.js, TypeScript, and Tailwind CSS.

## Features

- Portfolio home, about, logs, and project pages
- Project records read from `data/projects.json`
- Responsive interface with custom motion and pointer effects

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Lucide React

## Getting Started

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env.local
```

Set `SITE_URL` in `.env.local` if needed, then run the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts

```bash
npm run dev
npm run lint
npm run build
npm run start
```

## Environment Variables

- `SITE_URL`: canonical public site URL used for metadata.
- `DATA_DIR`: optional directory containing `projects.json`; defaults to `./data`.

Never commit `.env.local` or real environment values.

## Project Data

Project records live in `data/projects.json` by default. Relative `DATA_DIR` values are resolved from the application working directory. The site reads project data at request time so updates to the JSON file appear without a rebuild.
