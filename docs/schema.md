# Database schema

The MongoDB collections and how they connect. Each team adds its own models here.
GitHub draws the diagram below automatically.

```mermaid
erDiagram
    USER ||--o{ COMMUNITY : "creates (moderator)"
    USER ||--o{ MEMBERSHIP : has
    COMMUNITY ||--o{ MEMBERSHIP : has
    USER ||--o{ BAN : has
    COMMUNITY ||--o{ BAN : has
    COMMUNITY ||--o{ POST : contains
    USER ||--o{ SAVED_POST : saves
    POST ||--o{ SAVED_POST : "saved as"
    USER ||--o{ POST : writes
    USER ||--o{ DRAFT : "keeps (private)"
    COMMUNITY |o--o{ DRAFT : "meant for"
    USER ||--o{ VOTE : casts
    POST ||--o{ VOTE : receives

    COMMUNITY {
        ObjectId _id PK
        string name UK "3-21 chars, lowercase"
        string description "max 500"
        string iconUrl "http(s) link or empty"
        string bannerUrl "http(s) link or empty"
        ObjectId creator FK "User"
        Rule[] rules "max 15"
        number memberCount
        date createdAt
        date updatedAt
    }

    MEMBERSHIP {
        ObjectId _id PK
        ObjectId user FK "User"
        ObjectId community FK "Community"
        date createdAt "when they joined"
        date updatedAt
    }

    BAN {
        ObjectId _id PK
        ObjectId user FK "the banned User"
        ObjectId community FK "Community"
        string reason "max 200"
        ObjectId bannedBy FK "the moderator (User)"
        date createdAt
        date updatedAt
    }

    POST {
        ObjectId _id PK
        string title "required, max 300, can't be edited"
        string type "text, image or link; can't change"
        string body "Markdown, max 40000"
        string imageUrl "image posts: Cloudinary https link"
        string imagePublicId "to delete the file from Cloudinary"
        string url "link posts: http(s) only, max 2000"
        object linkPreview "title, description, imageUrl, siteName (not used yet)"
        ObjectId community FK "Community"
        ObjectId author FK "User"
        number score "changed by voting (Team 3)"
        number commentCount "changed by comments (Baher)"
        boolean isDeleted "author deleted it (soft delete)"
        boolean isRemoved "a moderator removed it"
        boolean isEdited "the body changed after posting"
        date createdAt
        date updatedAt
    }

    DRAFT {
        ObjectId _id PK
        ObjectId author FK "User, the only one who can see it"
        ObjectId community FK "Community, may be empty"
        string type "text or link"
        string title "may be empty, max 300"
        string body "max 40000"
        string url "max 2000, checked when published"
        date createdAt
        date updatedAt "last saved"
    }

    SAVED_POST {
        ObjectId _id PK
        ObjectId user FK "User"
        ObjectId post FK "Post"
        date createdAt "when it was saved"
        date updatedAt
    }
    VOTE {
        ObjectId _id PK
        ObjectId user FK "User who voted"
        ObjectId post FK "Post that was voted on"
        number value "1 = upvote, -1 = downvote (never 0)"
    }
```

## Communities and saved posts (Taher)

- **Rule** is not a collection. It lives inside its community: `title` (required, max 100) and `description` (max 500).
- **Membership** means "this user joined this community", and **Ban** means "this user is banned from it".
- The **creator** is the community's moderator, so there is no separate moderators list.
- **SavedPost** means "this user saved this post". It's a separate collection, so a post doesn't need a list of everyone who saved it.
- `memberCount` is saved on the community and changed with `$inc`, so we don't count memberships on every request.

| Collection | Index | Why |
| --- | --- | --- |
| Community | `name` (unique) | two communities can't share a name |
| Community | `name` + `description` (text) | search |
| Membership | `user` + `community` (unique) | a user joins only once; finds my communities |
| Membership | `community` | lists the members |
| Ban | `user` + `community` (unique) | a user is banned only once |
| Ban | `community` | lists the bans |
| SavedPost | `user` + `post` (unique) | a user saves a post only once; "did I save it?" |
| SavedPost | `user` + `createdAt` | my saved posts, newest first |

## Posts and drafts (Omar)

- **Soft delete:** a deleted or removed post stays in the database, only marked (`isDeleted` / `isRemoved`). Its comments stay attached and moderators keep the evidence. The API hides the content: the title becomes `[deleted]` or `[removed by moderators]`.
- **`title`, `type`, `url` and the image can't change** after posting. Only `body` (the text or the image's caption) can be edited, which sets `isEdited`.
- **`score` and `commentCount`** are kept on the post and changed with `$inc` by voting and comments, so lists don't count votes and comments on every request.
- **Images** are stored on Cloudinary, not in MongoDB. The post keeps only the link and the `imagePublicId` needed to delete the file.
- **Drafts are a separate collection**, not a flag on Post. Every list (community page, profiles, saved, search, feed) reads `posts`, so a draft can never appear in one. A draft may be half-finished; all the post rules run when it's published, and then the draft is deleted. Drafts are really deleted (never public, so nothing to keep). At most 50 per user.

| Collection | Index | Why |
| --- | --- | --- |
| Post | `community` + `createdAt` | newest posts of a community (community page, feed) |
| Post | `author` + `createdAt` | newest posts of a user (profile page) |
| Post | `title` + `body` (text) | search |
| Draft | `author` + `updatedAt` | my drafts, last saved first |

## Voting (Joe)

- **Vote** means "this user voted on this post". `value` is `1` (upvote) or `-1` (downvote). Taking a vote back **deletes** the document, so `0` is never stored. Switching a vote updates the same document.
- **One vote per user per post** is enforced by the database itself with a unique index, so even simultaneous requests can't create a second vote.
- **`Post.score`** is changed with `$inc` by the difference between the new and old vote (for example up to down is -2), so the score is never recounted. The feed reads each post's own vote from this collection (`userVote`).

| Collection | Index | Why |
| --- | --- | --- |
| Vote | `user` + `post` (unique) | one vote per user per post; finds my vote on a post |


`User` (Team 2) is shown without fields until Team 2 adds them.
