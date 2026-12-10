# DevConnect

DevConnect is a full-stack developer community application built with the same core stack and folder organization as the reference VV Login project: **HTML, CSS, TypeScript, Bun, Express, MongoDB Atlas and Mongoose**.

## Features
- Register, log in and log out
- Password hashing with bcrypt
- JWT-protected API routes
- Community feed: create, like, comment on and delete your own posts
- Developer profiles with editable bio and skills
- Follow and unfollow developers
- Search people by name or skill
- Share projects with tech stack, repository and live-demo links
- Responsive dashboard and community layout

## Folder structure

```text
devconnect/
├── server.ts
├── models/
│   ├── User.ts
│   ├── Post.ts
│   └── Project.ts
├── routes/
│   ├── auth.ts
│   ├── middleware.ts
│   ├── posts.ts
│   ├── users.ts
│   └── projects.ts
├── shared/
│   └── types.ts
├── client/
│   ├── auth.ts
│   └── app.ts
├── public/
│   ├── index.html
│   ├── dashboard.html
│   └── style.css
├── deploy/
├── Dockerfile
├── .dockerignore
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

## Local setup (Windows)

1. Install Bun and VS Code.
2. Create a free MongoDB Atlas cluster and database user.
3. In MongoDB Atlas, add your development IP address under **Network Access**. For a learning setup, Atlas also supports allowing `0.0.0.0/0`; use that only if necessary and protect the database with a strong password.
4. Copy `.env.example` to `.env`.
5. Put your Atlas connection string in `MONGODB_URI`. Add `/devconnect` as the database name.
6. Set a long random value for `JWT_SECRET`.
7. Open a terminal in this project folder and run:

```powershell
bun install
bun start
```

8. Open `http://localhost:3000`, create an account and try the feed.

## Environment variables

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/devconnect
JWT_SECRET=use-a-long-random-secret
PORT=3000
```

Never commit `.env` or share your Atlas password.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/posts` | List/create posts |
| POST | `/api/posts/:id/like` | Like/unlike |
| POST | `/api/posts/:id/comments` | Add comment |
| DELETE | `/api/posts/:id` | Delete own post |
| GET | `/api/projects` | Browse projects |
| GET | `/api/projects/mine` | List own projects |
| POST | `/api/projects` | Add project |
| DELETE | `/api/projects/:id` | Delete own project |
| GET | `/api/users/search?q=` | Search developers |
| GET | `/api/users/suggested` | Suggested developers |
| GET | `/api/users/:id` | View public profile |
| PUT | `/api/users/profile/me` | Update own profile |
| POST | `/api/users/:id/follow` | Follow/unfollow |

## Deployment plan

- **Frontend and app:** Vercel is best suited to static frontend assets, but this project currently serves its frontend and API from one Bun/Express server. Vercel serves the built `public/` frontend; the Express API runs separately on an Ubuntu VM.
- **Backend:** Ubuntu cloud VM with Docker and Nginx, following the supplied setup guide.
- **Domain:** DuckDNS points to the backend VM public IP. Use Certbot for HTTPS.
- **Database:** MongoDB Atlas.

Do not deploy until the local app has been tested with your own Atlas credentials. A cloud VM is required for the DuckDNS backend; DuckDNS is a DNS service, not an application host.

See [setup.md](setup.md) for the complete Windows, MongoDB Atlas, Vercel, Docker, Nginx and DuckDNS deployment steps.
