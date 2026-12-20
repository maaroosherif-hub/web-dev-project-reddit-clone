import Community from '../models/Community.js';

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
            return res.json({ communities: [] });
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