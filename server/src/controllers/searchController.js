import Community from '../models/Community.js';
import Post from '../models/Post.js';
import User from '../models/User.js';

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

        const communities = await Community.find({
            $text: { $search: query }
        })
            .select('_id name description iconUrl memberCount')
            .sort({
                score: { $meta: 'textScore' },
                memberCount: -1
            })
            .limit(20);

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
        const posts = await Post.find({
            $text: { $search: query },
            isDeleted: false,
            isRemoved: false
        })
            .select('_id type title body imageUrl url linkPreview community author score commentCount isEdited createdAt')
            .sort({ relevance: { $meta: 'textScore' } })
            .limit(20)
            .populate('community', 'name iconUrl')
            .populate('author', 'username');
        res.json({
            posts: posts
                .filter(post => post.community !== null)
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

        const users = await User.find({
            $text: { $search: query }
        })
            .select('_id username displayName bio avatarUrl')
            .sort({ relevance: { $meta: 'textScore' } })
            .limit(20);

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