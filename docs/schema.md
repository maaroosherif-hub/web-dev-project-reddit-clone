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
    USER }|--o{ CONVERSATION : "chats in (2 users)"
    CONVERSATION ||--o{ MESSAGE : contains
    USER ||--o{ MESSAGE : sends
    USER ||--o{ COMMENT : writes
    POST ||--o{ COMMENT : has
    COMMENT |o--o{ COMMENT : "replies to"
    USER ||--o{ COMMENT_VOTE : casts
    COMMENT ||--o{ COMMENT_VOTE : receives
    USER ||--o{ VOTE : casts
    POST ||--o{ VOTE : receives
    USER ||--o{ NOTIFICATION : gets
    POST |o--o{ NOTIFICATION : about

    USER {
        ObjectId _id PK
        string username UK "3-20 chars, lowercase, a-z 0-9 _ -"
        string email UK "lowercase"
        string passwordHash "bcrypt hash, never sent (select false)"
        string displayName "max 30"
        string bio "max 200"
        string avatarUrl
        string passwordResetHash "forgot password, never sent"
        date passwordResetExpires "never sent"
        date createdAt "cake day"
        date updatedAt
    }

    COMMENT {
        ObjectId _id PK
        ObjectId postId FK "Post"
        ObjectId parentId FK "Comment, null = top-level"
        string path "ancestry, e.g. c1/c5/"
        ObjectId author FK "User"
        string body "required while alive, max 10000"
        number upvotes "min 0"
        number downvotes "min 0"
        boolean isDeleted "author deleted it"
        boolean isRemoved "a moderator removed it"
        boolean isEdited
        boolean isFlagged "the AI moderator flagged it"
        string flagReason "mods only"
        date createdAt
        date updatedAt
    }

    COMMENT_VOTE {
        ObjectId _id PK
        ObjectId user FK "User"
        ObjectId comment FK "Comment"
        number value "1 or -1"
        date createdAt
        date updatedAt
    }

    VOTE {
        ObjectId _id PK
        ObjectId user FK "User"
        ObjectId post FK "Post"
        number value "1 or -1"
    }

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

    CONVERSATION {
        ObjectId _id PK
        ObjectId[] participants FK "exactly 2 Users"
        string key UK "the 2 user ids, sorted, joined by :"
        object lastMessage "body, sender, createdAt (copy for the inbox)"
        date createdAt
        date updatedAt "moves on every new message"
    }

    MESSAGE {
        ObjectId _id PK
        ObjectId conversation FK "Conversation"
        ObjectId sender FK "User"
        string body "required, max 2000"
        date readAt "empty until the other user reads it"
        date createdAt
        date updatedAt
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId user FK "who gets it"
        string type "comment_on_post, reply_to_comment, post_upvoted, post_removed, banned"
        ObjectId actor FK "User who did it"
        ObjectId post FK "Post, if any"
        ObjectId comment FK "Comment, if any"
        ObjectId community FK "Community, if any"
        number count "upvotes grouped, default 1"
        date readAt "empty = unread"
        date createdAt
        date updatedAt "moves when a grouped upvote is added"
    }
```

## Users (Marwan)

- **Passwords** are never stored, only a bcrypt hash (`passwordHash`). It has `select: false`, so a normal query never loads it, and `toJSON` removes it in case one does.
- **Forgot password** keeps only a hash of the one-time code and when it expires. Both are `select: false` too.
- `username` and `email` are saved in lowercase, so "Marwan" and "marwan" are the same account.

| Collection | Index | Why |
| --- | --- | --- |
| User | `username` (unique) | one account per name; login and profile pages |
| User | `email` (unique) | one account per email; login |
| User | `username` + `displayName` (text) | search |

## Comments (Baher, Omar)

- **Nested replies** use `parentId` (the comment it answers) and `path` (all its ancestors, e.g. `c1/c5/`), so a whole thread loads with one query sorted by `path`.
- **Deleted / removed** comments stay so the replies under them keep their place. The text is erased and shown as `[deleted]` or `[removed]`.
- **Votes:** the comment keeps only the counts (`upvotes`, `downvotes`). **CommentVote** remembers who voted which way, so nobody votes twice. "No vote" is no document at all.
- **AI moderation** sets `isFlagged` and `flagReason` for moderators to review.

| Collection | Index | Why |
| --- | --- | --- |
| Comment | `postId` + `path` | a post's whole thread in order |
| Comment | `author` + `createdAt` | a user's comments, newest first (profile) |
| CommentVote | `user` + `comment` (unique) | one vote per user per comment; "my votes on these comments" |

## Voting (Youssef)

- **Vote** means "this user voted on this post": `value` is 1 or -1. Taking a vote back deletes the document.
- The post's `score` is changed with `$inc` in the same request, so lists never count votes.

| Collection | Index | Why |
| --- | --- | --- |
| Vote | `user` + `post` (unique) | one vote per user per post; "my votes on these posts" (`userVote`) |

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

## Chat (Taher)

- **Conversation** is a chat between exactly 2 users (`participants`). `key` is the two user ids sorted and joined (`"<smaller id>:<bigger id>"`), and it's unique, so two people can only ever have one chat, even if both press Message at the same moment.
- **Message** is one message: `conversation`, `sender`, `body` (max 2000), and `readAt` (empty until the other person opens the chat).
- `lastMessage` (body, sender, time) is copied onto the conversation when a message is sent, so the inbox doesn't read the messages collection for every chat. Sending also moves the conversation's `updatedAt`, which keeps the inbox sorted.
- Unread = messages in my chats, not sent by me, with no `readAt`. It's counted when asked, not stored, so it can't get out of sync.
- Messages are paged by `_id` (`?before=<id>`), not by page number: new messages keep arriving, and page numbers would shift and show the same message twice.

| Collection | Index | Why |
| --- | --- | --- |
| Conversation | `key` (unique) | one chat per pair of users |
| Conversation | `participants` + `updatedAt` | my inbox, most recent first |
| Message | `conversation` + `_id` | a chat's messages, newest first, and "older than this id" |
| Message | `conversation` + `sender` + `readAt` | unread counts and "mark as read" |

## Notifications (Taher, planned as Youssef's bonus)

- One **Notification** = one thing to tell a user. Only the `type` and the ids are saved; the website writes the sentence ("u/sam replied to your comment"), so changing the wording doesn't need a database change.
- Made by `server/src/utils/notify.js` after a new comment or reply, a new upvote, a moderator removing a post, and a ban. You never get a notification for your own action.
- **Upvotes are grouped:** one unread notification per post, and each new upvote adds 1 to `count` and moves `updatedAt`. 50 upvotes = one notification "got 50 upvotes", not 50. Once it's read, the next upvote starts a new one.
- Sent live with socket.io (`notification:new`) to the room `user:<id>`, the same room the chat uses.
- Unread = `readAt` is empty. Counted when asked, like chat.

| Collection | Index | Why |
| --- | --- | --- |
| Notification | `user` + `updatedAt` | my notifications, newest first |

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

