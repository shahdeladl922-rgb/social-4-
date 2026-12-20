import { Model } from "mongoose";
import type { PopulateOptions, ProjectionType, UpdateQuery } from "mongoose";
import type { QueryOptions } from "mongoose";
import type { QueryFilter, Types } from "mongoose";
import { number } from "zod";

export abstract class DBRepository<TDocument> {
  constructor(public readonly model: Model<TDocument>) {}

  create = async (data: Partial<TDocument>) => {
    return await this.model.create(data);
  };

  paginate = async ({
    page = 1,
    limit = 2,
    populate,
    sort,
    search,
  }: {
    page?: number | string;
    limit?: number | string;
    populate?: any;
    sort?: any;
    search?: QueryFilter<TDocument>;
  }) => {
    page = Number(page) || 1;
    limit = Number(limit) || 2;

    if (page < 0) page = 1;
    if (limit < 0) limit = 2;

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

  find = async ({
    filter,
    options = {},
  }: {
    filter: QueryFilter<TDocument>;
    options?: QueryOptions<TDocument>;
  }) => {
    let query = this.model.find(filter);
    if (options?.select) query = query.select(options?.select);
    if (options?.limit) query = query.limit(options?.limit);
    if (options?.skip) query = query.skip(options?.skip);
    if (options?.populate)
      query = query.populate(options?.populate as PopulateOptions);
    return await query.exec();
  };

  findById = async (id: Types.ObjectId) => {
    return await this.model.findById(id);
  };

  findByIdAndUpdate = async ({
    id,
    update,
    options = {},
  }: {
    id: any;
    update: Partial<TDocument>;
    options?: QueryOptions<TDocument>;
  }) => {
    return await this.model.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
      ...options,
    });
  };

  findOne = async ({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<TDocument>;
    projection?: ProjectionType<TDocument>;
    options?: QueryOptions<TDocument>;
  }) => {
    let query = this.model.findOne(filter);
    if (options?.select) query = query.select(options?.select);
    if (options?.populate)
      query = query.populate(options?.populate as PopulateOptions);
    return await query.exec();
  };

  findOneAndUpdate = async ({
    filter,
    update,
    options = {},
  }: {
    filter: QueryFilter<TDocument>;
    update: UpdateQuery<TDocument>;
    options?: QueryOptions<TDocument>;
  }) => {
    return await this.model.findOneAndUpdate(filter, update, {
      new: true,
      runValidators: true,
      ...options,
    });
  };

  deleteMany = async ({ filter }: { filter: QueryFilter<TDocument> }) => {
    return await this.model.deleteMany(filter);
  };

  updateMany = async ({
    filter,
    update,
  }: {
    filter: QueryFilter<TDocument>;
    update: UpdateQuery<TDocument>;
  }) => {
    return await this.model.updateMany(filter, update);
  };

  findOneAndDelete = async ({
    filter
}: {
    filter: QueryFilter<TDocument>;
}) => {
    return await this.model.findOneAndDelete(filter);
};
}
