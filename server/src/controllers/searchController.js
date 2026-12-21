import Community from '../models/Community.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { attachUserVotes } from '../utils/attachUserVotes.js';
import Comment from '../models/Comment.js';


function mergeSearchResults(...resultArrays) {
    const uniqueResults = new Map();

    for (const item of resultArrays.flat()) {
        const id = item._id.toString();

        if (!uniqueResults.has(id)) {
            uniqueResults.set(id, item);
        }
    }

    return [...uniqueResults.values()].slice(0, 20);
}


function formatSearchPost(post) {
    return {
        id: post._id.toString(),
        type: post.type,
        title: post.title,
        body: post.body,
        imageUrl: post.imageUrl,
        url: post.url,
        linkPreview: post.linkPreview ?? null,

        community: {
            id: post.community._id.toString(),
            name: post.community.name,
            iconUrl: post.community.iconUrl
        },

        author: {
            id: post.author?._id.toString() ?? null,
            username: post.author?.username ?? null
        },

        score: post.score,
        commentCount: post.commentCount,
        isEdited: post.isEdited,
        createdAt: post.createdAt
    };
}


async function findMatchingAuthorIds(escapedQuery) {
    const matchingUsers = await User.find({
        $or: [
            {
                username: {
                    $regex: '^' + escapedQuery,
                    $options: 'i'
                }
            },
            {
                displayName: {
                    $regex: '\\b' + escapedQuery,
                    $options: 'i'
                }
            }
        ]
    })
        .select('_id')
        .limit(20);

    return matchingUsers.map(user => user._id);
}


async function findMatchingPosts(query, mediaOnly = false) {
    const escapedQuery = query.replace(
        /[.*+?^${}()|[\]\\]/g, '\\$&'
    );

    const authorIds = await findMatchingAuthorIds(escapedQuery);

    const filters = {
        isDeleted: false,
        isRemoved: false
    };

    if (mediaOnly) {
        filters.type = 'image';
    }

    const [authorMatches, prefixMatches, textMatches] = await Promise.all([
        Post.find({
            ...filters,
            author: { $in: authorIds }
        })
            .select('_id type title body imageUrl url linkPreview community author score commentCount isEdited createdAt')
            .sort({ createdAt: -1 })
            .limit(20)
            .populate('community', 'name iconUrl')
            .populate('author', 'username'),

        Post.find({
            ...filters,
            title: {
                $regex: '\\b' + escapedQuery,
                $options: 'i'
            }
        })
            .select('_id type title body imageUrl url linkPreview community author score commentCount isEdited createdAt')
            .sort({ createdAt: -1 })
            .limit(20)
            .populate('community', 'name iconUrl')
            .populate('author', 'username'),

        Post.find({
            ...filters,
            $text: { $search: query }
        })
            .select('_id type title body imageUrl url linkPreview community author score commentCount isEdited createdAt')
            .sort({ relevance: { $meta: 'textScore' } })
            .limit(20)
            .populate('community', 'name iconUrl')
            .populate('author', 'username')
    ]);

    return mergeSearchResults(
        authorMatches.filter(post => post.community !== null),
        prefixMatches.filter(post => post.community !== null),
        textMatches.filter(post => post.community !== null)
    );
}


export const searchSuggestions = async (req, res, next) => {
    try {
        const q = req.query.q;

        if (typeof q !== 'string' || q.trim().length > 100) {
            return res.status(400).json({
                message: 'Invalid search query'
            });
        }

        const query = q.trim().toLowerCase();

        if (query.length < 2) {
            return res.json({ communities: [], users: [] });
        }

        const escapedQuery = query.replace(
            /[.*+?^${}()|[\]\\]/g, '\\$&'
        );

        const communities = await Community.find({
            name: { $regex: '^' + escapedQuery }
        })
            .select('_id name description iconUrl memberCount')
            .sort({ memberCount: -1 })
            .limit(5);

        const users = await User.find({
            username: { $regex: '^' + escapedQuery }
        })
            .select('_id username displayName avatarUrl')
            .sort({ username: 1 })
            .limit(5);

        res.json({
            communities: communities.map(community => ({
                id: community._id.toString(),
                name: community.name,
                description: community.description,
                iconUrl: community.iconUrl,
                memberCount: community.memberCount
            })),

            users: users.map(user => ({
                id: user._id.toString(),
                username: user.username,
                displayName: user.displayName,
                avatarUrl: user.avatarUrl
            }))
        });

    } catch (error) {
        next(error);
    }
};


export const searchCommunities = async (req, res, next) => {
    try {
        const q = req.query.q;

        if (typeof q !== 'string' || q.trim().length > 100) {
            return res.status(400).json({
                message: 'Invalid search query'
            });
        }

        const query = q.trim();

        if (query.length < 2) {
            return res.json({ communities: [] });
        }

        const escapedQuery = query.toLowerCase().replace(
            /[.*+?^${}()|[\]\\]/g, '\\$&'
        );

        const [prefixMatches, textMatches] = await Promise.all([
            Community.find({
                name: { $regex: '^' + escapedQuery }
            })
                .select('_id name description iconUrl memberCount')
                .sort({ memberCount: -1 })
                .limit(20),

            Community.find({
                $text: { $search: query }
            })
                .select('_id name description iconUrl memberCount')
                .sort({
                    score: { $meta: 'textScore' },
                    memberCount: -1
                })
                .limit(20)
        ]);

        const communities = mergeSearchResults(
            prefixMatches,
            textMatches
        );

        res.json({
            communities: communities.map(community => ({
                id: community._id.toString(),
                name: community.name,
                description: community.description,
                iconUrl: community.iconUrl,
                memberCount: community.memberCount
            }))
        });

    } catch (error) {
        next(error);
    }
};


export const searchPosts = async (req, res, next) => {
    try {
        const q = req.query.q;

        if (typeof q !== 'string' || q.trim().length > 100) {
            return res.status(400).json({
                message: 'Invalid search query'
            });
        }

        const query = q.trim();

        if (query.length < 2) {
            return res.json({ posts: [] });
        }

        const posts = await findMatchingPosts(query);

        // userVote for the vote buttons (null for a guest)
        res.json({
            posts: await attachUserVotes(posts.map(formatSearchPost), req.user?.id)
        });

    } catch (error) {
        next(error);
    }
};


export const searchUsers = async (req, res, next) => {
    try {
        const q = req.query.q;

        if (typeof q !== 'string' || q.trim().length > 100) {
            return res.status(400).json({
                message: 'Invalid search query'
            });
        }

        const query = q.trim();

        if (query.length < 2) {
            return res.json({ users: [] });
        }

        const escapedQuery = query.toLowerCase().replace(
            /[.*+?^${}()|[\]\\]/g, '\\$&'
        );

        const [prefixMatches, textMatches] = await Promise.all([
            User.find({
                username: { $regex: '^' + escapedQuery }
            })
                .select('_id username displayName bio avatarUrl')
                .sort({ username: 1 })
                .limit(20),

            User.find({
                $text: { $search: query }
            })
                .select('_id username displayName bio avatarUrl')
                .sort({ relevance: { $meta: 'textScore' } })
                .limit(20)
        ]);

        const users = mergeSearchResults(
            prefixMatches,
            textMatches
        );

        res.json({
            users: users.map(user => ({
                id: user._id.toString(),
                username: user.username,
                displayName: user.displayName,
                bio: user.bio,
                avatarUrl: user.avatarUrl
            }))
        });

    } catch (error) {
        next(error);
    }
};


export const searchMedia = async (req, res, next) => {
    try {
        const q = req.query.q;

        if (typeof q !== 'string' || q.trim().length > 100) {
            return res.status(400).json({
                message: 'Invalid search query'
            });
        }

        const query = q.trim();

        if (query.length < 2) {
            return res.json({ media: [] });
        }

        const media = await findMatchingPosts(query, true);

        res.json({
            media: await attachUserVotes(media.map(formatSearchPost), req.user?.id)
        });

    } catch (error) {
        next(error);
    }
};

export const searchComments = async (req, res, next) => {
    try {
        const q = req.query.q;

        if (typeof q !== 'string' || q.trim().length > 100) {
            return res.status(400).json({
                message: 'Invalid search query'
            });
        }

        const query = q.trim();

        if (query.length < 2) {
            return res.json({ comments: [] });
        }

        const escapedQuery = query.replace(
            /[.*+?^${}()|[\]\\]/g, '\\$&'
        );

        const comments = await Comment.find({
            body: {
                $regex: escapedQuery,
                $options: 'i'
            },
            isDeleted: false,
            isRemoved: false
        })
            .select('_id body author postId upvotes downvotes createdAt')
            .sort({ createdAt: -1 })
            .limit(20)
            .populate('author', 'username')
            .populate({
                path: 'postId',
                select: 'title community',
                match: {
                    isDeleted: false,
                    isRemoved: false
                },
                populate: {
                    path: 'community',
                    select: 'name'
                }
            });

        res.json({
            comments: comments
                .filter(comment => comment.postId?.community)
                .map(comment => ({
                    id: comment._id.toString(),
                    body: comment.body,

                    author: {
                        id: comment.author?._id.toString() ?? null,
                        username: comment.author?.username ?? null
                    },

                    post: {
                        id: comment.postId._id.toString(),
                        title: comment.postId.title,
                        community: comment.postId.community.name
                    },

                    upvotes: comment.upvotes,
                    downvotes: comment.downvotes,
                    createdAt: comment.createdAt
                }))
        });

    } catch (error) {
        next(error);
    }
};