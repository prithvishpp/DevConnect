# DevConnect setup and deployment

## A. Run locally on Windows

1. Install Bun and VS Code.
2. Create a MongoDB Atlas free cluster and a database user.
3. In Atlas → Network Access, allow your current IP address. For a short learning/demo setup, you may use `0.0.0.0/0`; use a strong database password and tighten this after deployment.
4. Copy `.env.example` to `.env`.
5. Set:
   - `MONGODB_URI` to your Atlas connection string, with `/devconnect` as the database name.
   - `JWT_SECRET` to a long random secret.
   - `PORT=3000`.
6. In the project folder, run:

```powershell
bun install
bun start
```

7. Visit `http://localhost:3000`, register a user, and test posts/projects.

## B. Deploy the backend to an Ubuntu VM with DuckDNS

DuckDNS is DNS only; you need an Ubuntu cloud VM with a public IPv4 address. Configure the VM firewall/security group to allow SSH (22), HTTP (80) and HTTPS (443).

1. Install Docker and Nginx on the VM.
2. Clone your GitHub repository.
3. Create the backend `.env` on the VM (do not commit it):

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/devconnect
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
PORT=3000
FRONTEND_ORIGIN=https://YOUR-VERCEL-PROJECT.vercel.app
```

4. Build and run:

```bash
docker build -t devconnect .
docker run -d --name devconnect --restart unless-stopped \
  --env-file .env -p 127.0.0.1:3000:3000 devconnect
```

5. Create a DuckDNS subdomain and point it to the VM public IP.
6. Copy `deploy/nginx-devconnect.conf` to `/etc/nginx/sites-available/devconnect.conf`, replace `YOUR_SUBDOMAIN.duckdns.org`, enable it, test and reload Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/devconnect.conf /etc/nginx/sites-enabled/devconnect.conf
sudo nginx -t
sudo systemctl reload nginx
```

7. Install Certbot and issue the HTTPS certificate:

```bash
sudo certbot --nginx -d YOUR_SUBDOMAIN.duckdns.org
```

8. Test `https://YOUR_SUBDOMAIN.duckdns.org/health`.

## C. Deploy the frontend to Vercel

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Set the Root Directory to the project folder (the folder containing `package.json`).
4. Build command: `bun run build`; Output Directory: `public`.
5. Before deploying, edit `public/config.js` and set:

```js
window.DEVCONNECT_API_BASE = "https://YOUR_SUBDOMAIN.duckdns.org";
```

6. Add the exact Vercel frontend origin to the backend `FRONTEND_ORIGIN` variable, rebuild/restart the backend container, and redeploy the frontend.
7. Register a test account and verify that records appear in MongoDB Atlas.

## Important notes

- Vercel hosts the static frontend; the Express API runs on the Ubuntu VM.
- DuckDNS points to the backend VM and does not host the backend itself.
- Use HTTPS for both frontend and backend.
- Never upload `.env`, Atlas credentials or JWT secrets to GitHub.
- For production, add rate limiting, email verification, moderation/reporting and stricter CORS/origin configuration.
