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

    SAVED_POST {
        ObjectId _id PK
        ObjectId user FK "User"
        ObjectId post FK "Post"
        date createdAt "when it was saved"
        date updatedAt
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

`User` (Team 2) and `Post` (Omar) are shown without fields until their owners add them.
