import Community from '../models/Community.js';
import Post from '../models/Post.js';
import User from '../models/User.js';


function mergeSearchResults(prefixMatches, textMatches) {
    const uniqueResults = new Map();

    for (const item of [...prefixMatches, ...textMatches]) {
        const id = item._id.toString();

        if (!uniqueResults.has(id)) {
            uniqueResults.set(id, item);
        }
    }

    return [...uniqueResults.values()].slice(0, 20);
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

        const communities = mergeSearchResults(prefixMatches, textMatches);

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
        const escapedQuery = query.replace(
            /[.*+?^${}()|[\]\\]/g, '\\$&'
        );

        const [prefixMatches, textMatches] = await Promise.all([
            Post.find({
                title: {
                    $regex: '\\b' + escapedQuery,
                    $options: 'i'
                },
                isDeleted: false,
                isRemoved: false
            })
                .select('_id type title body imageUrl url linkPreview community author score commentCount isEdited createdAt')
                .sort({ createdAt: -1 })
                .limit(20)
                .populate('community', 'name iconUrl')
                .populate('author', 'username'),

            Post.find({
                $text: { $search: query },
                isDeleted: false,
                isRemoved: false
            })
                .select('_id type title body imageUrl url linkPreview community author score commentCount isEdited createdAt')
                .sort({ relevance: { $meta: 'textScore' } })
                .limit(20)
                .populate('community', 'name iconUrl')
                .populate('author', 'username')
        ]);

        const posts = mergeSearchResults(
            prefixMatches.filter(post => post.community !== null),
            textMatches.filter(post => post.community !== null)
        );
        res.json({
            posts: posts
                .map(post => ({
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
                }))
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

        const users = mergeSearchResults(prefixMatches, textMatches);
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