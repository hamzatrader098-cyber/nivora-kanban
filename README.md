# NIVORA Kanban

A modern, private Kanban board application built with Next.js 16, Supabase, and glassmorphism design.

## Features

- 🎯 **Private Kanban Board**: One personal board per user with 5 customizable columns
- 🔐 **Authentication**: Email/password, Google OAuth, and Email OTP/magic link
- 🎨 **Glassmorphism UI**: Beautiful, modern interface with light/dark themes
- 📱 **Responsive Design**: Works perfectly on desktop and mobile
- 🎯 **Task Management**: Create, edit, delete tasks with priority levels (Low/Medium/High)
- 🔄 **Real-time Updates**: Live updates across the board
- 🚀 **Fast Performance**: Built with Next.js 16 and Tailwind CSS

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth)
- **UI Components**: Custom glassmorphism components
- **State Management**: React Context + Server Actions
- **Deployment**: Vercel

## Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/hamzazakir09876/nivora-kanban.git
cd nivora-kanban
npm install
```

### 2. Setup Environment

Create a `.env.local` file:

```bash
# Copy from .env.example
cp .env.example .env.local

# Add your Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Setup Supabase

1. Create a new project on [Supabase Dashboard](https://supabase.com/dashboard)
2. Run the migration from `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor
3. Configure Google OAuth (optional):
   - Go to Authentication → Providers → Google
   - Add your Google OAuth credentials

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── app/                    # Next.js app router
│   ├── auth/              # Authentication pages
│   ├── board/             # Kanban board page
│   └── profile/          # User profile page
├── components/            # React components
│   ├── ui/               # Reusable UI components
│   └── kanban/           # Kanban-specific components
├── lib/                  # Utility functions and configurations
│   ├── auth-context.tsx  # Authentication context
│   ├── actions/          # Server actions
│   └── supabase/         # Supabase client setup
└── types/                # TypeScript type definitions
```

## Database Schema

The application uses the following tables:

- **profiles**: User profiles
- **boards**: User's private board (one per user)
- **columns**: Board columns (5 default columns)
- **tasks**: Tasks within columns

Row Level Security (RLS) ensures users can only access their own data.

## Authentication Methods

1. **Email/Password**: Traditional login with password
2. **Google OAuth**: Sign in with Google account
3. **Email OTP/Magic Link**: Passwordless authentication

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables from `.env.local`
4. Deploy

### GitHub Pages

1. Create a GitHub repository
2. Push your code
3. Enable GitHub Pages in repository settings

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key |

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License

## Support

For support, please open an issue in the GitHub repository.