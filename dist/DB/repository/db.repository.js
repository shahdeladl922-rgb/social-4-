"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DBRepository = void 0;
class DBRepository {
    model;
    constructor(model) {
        this.model = model;
    }
    create = async (data) => {
        return await this.model.create(data);
    };
    paginate = async ({ page = 1, limit = 2, populate, sort, search, }) => {
        page = Number(page) || 1;
        limit = Number(limit) || 2;
        if (page < 0)
            page = 1;
        if (limit < 0)
            limit = 2;
        const skip = (page - 1) * limit;
        const [data, totalDoc] = await Promise.all([
            this.model
                .find({ ...(search ?? {}) })
                .limit(limit)
                .skip(skip)
                .populate(populate)
                .sort(sort),
            this.model.countDocuments({ ...(search ?? {}) }),
        ]);
        const totalPages = Math.ceil(totalDoc / limit);
        return {
            meta: {
                currentPage: page,
                totalPages,
                totalDoc,
                limit,
            },
            data,
        };
    };
    find = async ({ filter, options = {}, }) => {
        let query = this.model.find(filter);
        if (options?.select)
            query = query.select(options?.select);
        if (options?.limit)
            query = query.limit(options?.limit);
        if (options?.skip)
            query = query.skip(options?.skip);
        if (options?.populate)
            query = query.populate(options?.populate);
        return await query.exec();
    };
    findById = async (id) => {
        return await this.model.findById(id);
    };
    findByIdAndUpdate = async ({ id, update, options = {}, }) => {
        return await this.model.findByIdAndUpdate(id, update, {
            new: true,
            runValidators: true,
            ...options,
        });
    };
    findOne = async ({ filter, projection, options, }) => {
        let query = this.model.findOne(filter);
        if (options?.select)
            query = query.select(options?.select);
        if (options?.populate)
            query = query.populate(options?.populate);
        return await query.exec();
    };
    findOneAndUpdate = async ({ filter, update, options = {}, }) => {
        return await this.model.findOneAndUpdate(filter, update, {
            new: true,
            runValidators: true,
            ...options,
        });
    };
    deleteMany = async ({ filter }) => {
        return await this.model.deleteMany(filter);
    };
    updateMany = async ({ filter, update, }) => {
        return await this.model.updateMany(filter, update);
    };
    findOneAndDelete = async ({ filter }) => {
        return await this.model.findOneAndDelete(filter);
    };
}
exports.DBRepository = DBRepository;
