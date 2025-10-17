# AutoScheduler - Personal Secretary

An intelligent personal secretary and auto-scheduler web application built with Next.js, TypeScript, and Supabase.

## Features

- 📅 **Google Calendar-style interface** with FullCalendar integration
- 🎯 **Smart event management** with duration, importance, and flexible scheduling
- 📊 **Dashboard** with metrics and task overview
- 🤖 **AI Assistant sidebar** for intelligent scheduling suggestions
- 🏷️ **Task management** with labels and hierarchical organization
- 📱 **Responsive design** with modern UI/UX

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Calendar**: FullCalendar
- **Database**: Supabase
- **State Management**: Zustand
- **Deployment**: Vercel
- **Code Quality**: ESLint, Prettier, Husky

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd AutoScheduler
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors
- `npm run format` - Format code with Prettier
- `npm run type-check` - Run TypeScript type checking

### Project Structure

```
AutoScheduler/
├── app/                 # Next.js app directory
│   ├── globals.css     # Global styles
│   ├── layout.tsx      # Root layout
│   └── page.tsx        # Home page
├── components/         # Reusable components
├── lib/               # Utility libraries
│   └── supabase.ts    # Supabase client
├── types/             # TypeScript type definitions
├── utils/             # Helper functions
└── public/            # Static assets
```

### Code Style

This project uses:
- **ESLint** for code linting
- **Prettier** for code formatting
- **Husky** for git hooks
- **lint-staged** for pre-commit checks

### Database Schema

The application uses Supabase with the following main tables:

- **events**: Calendar events with scheduling information
- **tasks**: Hierarchical task management
- **users**: User authentication and profiles

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically on push

### Environment Variables

Make sure to set these environment variables in your deployment platform:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

This project is licensed under the MIT License. 