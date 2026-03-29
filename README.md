# Bank App

Modern banking web application with authentication, multi-currency accounts, transfers, exchange operations, transaction history, and analytics dashboard.

## Features

- User registration and login with Supabase Auth
- Personal accounts for each user
- Multi-currency accounts
- Money transfers between accounts
- Currency exchange
- Personal transaction history
- Balance analytics chart
- Modern fintech-style UI
- Modal-based actions for account creation, transfer, and exchange

## Tech Stack

- **Frontend:** Next.js, React, TypeScript
- **Styling:** Tailwind CSS, shadcn/ui
- **Backend / Database / Auth:** Supabase
- **Charts:** Recharts
- **Icons:** Lucide React

## Getting Started

### 1. Clone the repository

git clone https://github.com/YOUR_USERNAME/bank-app.git
cd bank-app

### 2. Install dependencies

npm install

### 3. Create environment variables

Create a file named:

.env.local

and add:

NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

### 4. Run the development server

npm run dev

Open http://localhost:3000

## Supabase Setup

Tables:

accounts:
- id
- name
- balance
- currency
- user_id

transactions:
- id
- from_account_id
- to_account_id
- amount
- created_at
- user_id

## Security

- Do not commit .env.local
- Use .env.example
- Keep keys in env variables

## Project Status

Includes:
- auth
- accounts
- transfers
- exchange
- analytics
- modals

## Author

Portfolio project
