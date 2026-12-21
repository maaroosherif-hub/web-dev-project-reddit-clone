# Contributions

Who built what, with the pull requests (PRs) on GitHub. Taken from the PR history
(`#12` = pull request 12). The feature split comes from [TEAM_PLAN.md](TEAM_PLAN.md).

| Person | Team | Main feature | Other work |
| --- | --- | --- | --- |
| Omar | Team 1 | Posts | Navbar, sidebar and app shell |
| Baher | Team 1 | Comments | AI moderation for comments |
| Marwan | Team 2 | Auth & Profiles | Forgot password |
| Etribby | Team 2 | Search | Media search |
| Taher | Team 3 | Communities & Moderation | Server skeleton, saved posts, Docker & Kubernetes, chat |
| Youssef (Joe) | Team 3 | Voting & Feed | |

## Omar (Team 1): Posts

- App shell: navbar (#1), left sidebar and page layout (#2), clean start for the team plan (#3), shell (#10)
- Posts: Post model, create and get routes, create page, post page (#17)
- Edit and delete, soft delete (#26)
- Image posts with Cloudinary: server (#27) and Image tab (#28)
- Link posts (#29)
- Markdown with Write/Preview tabs (#30)
- Drafts (#31)
- Postman collection and schema for posts and drafts (#32)

## Baher (Team 1): Comments

- Comments UI, model, comment tree (#4), backend (#5), Postman collection (#6)
- Comment votes (#11)
- Load more replies (#12)
- AI moderation service, FastAPI + LangGraph (#13), OpenAI option (#41)
- Comments connected to the team server (#14)
- Real login (#33), login popup for guests and closed threads (#34), Best sort fix (#35)
- Postman collection for the team server (#39)

## Marwan (Team 2): Auth & Profiles

- Sign up and log in, JWT, profiles, settings (#25)
- Forgot password (#40)
- Fix: reconnected the saved posts routes (#37)

## Etribby (Team 2): Search

- Search: live dropdown, results page, text indexes (#36)
- Prefix matching (#38)
- Media search and search by author (#42)

## Taher (Team 3): Communities & Moderation

- Server skeleton and MongoDB Atlas connection (#7)
- Communities: create, join/leave, rules, members, bans (#8)
- Community page, create form and mod tools (#18)
- Communities Postman collection and schema diagram (#19)
- Community icon and banner (#20)
- Bonus: saved posts (#21)
- Bonus: Docker and Kubernetes (#22)
- Bonus: chat with live updates (#45)
- Communities and saved posts on the real login (#46)

Fixes done for teammates who were unavailable:

- Search: added the missing `searchMedia` that made the site blank (#43), for Etribby
- Voting and feed on the real login (#44), for Youssef
- Votes on every page, not only the home feed (#48), for Youssef
- Removed the old dev login once every feature used the real one (#47)
- Docs: missing models in schema.md, Search Postman collection, this file (this PR)

## Youssef (Joe) (Team 3): Voting & Feed

- Vote model with one vote per user per post (#15)
- Vote buttons, sort tabs and the vote/feed API calls (#16)
- Vote route with an atomic score update (#23)
- Home feed: New/Top, Top by day/week/all time, infinite scroll (#24)
- Top by month and year added later by Taher (this PR)
