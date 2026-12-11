# Task 2: Huddle — Social Media Platform

Features: user profiles (name, bio, photo), posts with optional image, comments, likes, follow/unfollow, following feed + "Everyone" feed, people search.

## Setup
```bash
# 1. Server
cd server
copy .env.example .env      # Windows (Mac/Linux: cp)
# open .env: paste your MongoDB URI and use database name codealpha_social
npm install
npm run seed                # demo users: maya@demo.com / demo1234
npm run dev                 # http://localhost:5001

# 2. Client (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5174
```

## API
| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | /api/auth/register, /login | – | Create account / log in |
| GET | /api/auth/me | ✔ | Current user |
| GET | /api/users?search= | – | Find people |
| GET | /api/users/:username | optional | Profile + posts |
| PUT | /api/users/me | ✔ | Edit my profile |
| POST | /api/users/:username/follow | ✔ | Follow / unfollow |
| GET | /api/posts/feed | ✔ | Posts from people I follow + mine |
| GET | /api/posts/explore | optional | Latest posts from everyone |
| POST | /api/posts | ✔ | Create post |
| DELETE | /api/posts/:id | ✔ (author) | Delete post |
| POST | /api/posts/:id/like | ✔ | Like / unlike |
| GET/POST | /api/posts/:id/comments | POST ✔ | List / add comments |
| DELETE | /api/posts/comments/:id | ✔ (author) | Delete comment |
