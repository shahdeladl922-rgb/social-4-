import { NextFunction, Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import { userRepository } from "../../DB/repository/user.repository";
import { S3Service } from "../../common/service/s3.service";
import { Types } from "mongoose";
import { AppError } from "../../common/utils/globalErrorHandling";
import RedisService from "../../DB/connectionRadis";
import { postRepository } from "../../DB/repository/post.repository";
import { randomUUID } from "node:crypto";
import { success_response } from "../../common/utils/success.response";
import notificationService from "../../common/service/notification.service";
import { AvailabilityEnum } from "../../common/enum/post.enum";

const client = new OAuth2Client();

class PostService {
  private readonly _userRepo = new userRepository();
  private readonly _postRepo = new postRepository();
  private readonly s3Service = new S3Service();

  constructor() {}

  //=========================test ============================//
  createPost = async (req: Request, res: Response, next: NextFunction) => {
    const { content, allowComment, availability, tags } = req.body;
    let fcmTokens: string[] = [];
    let mentions: Types.ObjectId[] = [];
    if (tags?.length) {
      const users = await this._userRepo.find({
        filter: {
          id: { $in: tags },
        },
      });

      if (users.length != tags.length) {
        throw new AppError("some of id tags not found");
      }

      for (const user of users) {
        if (user._id.toString() == req.user._id.toString())
          throw new AppError("you can not tag your self");
        const tokens = await RedisService.getFCMs(user._id);
        fcmTokens.push(...tokens);
        mentions.push(user._id);
      }
    }

    const folderId = randomUUID();
    let keys: string[] = [];
    if (req.files?.length) {
      keys = (await this.s3Service.uploadFiles({
        files: req.files as Express.Multer.File[],
        path: `users/${req.user._id}/posts/${folderId}`,
      })) as string[];
    }

    const post = await this._postRepo.create({
      content,
      attachments: keys,
      allowComment,
      createdBy: req.user._id,
      tags: mentions,
      folderId,
      availability,
    });

    if (!post) {
      await this.s3Service.deleteFiles(keys);
      throw new AppError("fail to create post");
    }

    success_response({
      res,
      statusCode: 2001,
      data: post,
    });
  };

  //========================= update ============================//
  updatePost = async (req: Request, res: Response, next: NextFunction) => {
    let { content, allowComment, availability, tags, removeTags, removeFiles } =
      req.body;

    const { postId } = req.params;

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
        createdBy: req.user._id,
      },
    });

    if (!post) {
      throw new AppError("post not found or notAuthorized", 400);
    }
    if (removeFiles?.length) {
      const validFiles = removeFiles.filter((file: string) => {
        return !post.attachments.includes(file);
      });

      if (validFiles.length) throw new AppError("some of key not exist");
      await this.s3Service.deleteFiles(removeFiles);
      post.attachments = post.attachments.filter((key: string) => {
        return !removeFiles.includes(key);
      });
    }

    const updatedTags = new Set(post.tags?.map((id) => id.toString()));
    removeTags?.forEach((element: string) => {
      updatedTags.delete(element);
    });

    let fcmTokens = [];

    if (tags?.length) {
      const users = await this._userRepo.find({
        filter: {
          _id: { $in: tags.map((id: string) => new Types.ObjectId(id)) },
        },
      });

      if (users.length !== tags.length) {
        throw new AppError("some of tag id not exist");
      }

      for (const user of users) {
        if (req.user._id.toString() == user._id.toString()) {
          throw new AppError("you can not tag yourself");
        }

        updatedTags.add(user._id.toString());
        const tokens = await RedisService.getFCMs(user._id);
        fcmTokens.push(...tokens);
      }
    }

    post.tags = [...updatedTags].map((id) =>
      Types.ObjectId.createFromHexString(id),
    );

    if (req.files?.length) {
      let urls = (await this.s3Service.uploadFiles({
        files: req.files as Express.Multer.File[],
        path: `users/${req.user._id}/posts/${post.folderId}`,
      })) as string[];
      post.attachments.push(...urls);
    }

    if (availability != undefined) post.availability = availability;
    if (allowComment != undefined) post.allowComment = allowComment;
    if (content != undefined) post.content = content;

    if (fcmTokens.length) {
      await notificationService.sendNotification({
        tokens: fcmTokens,
        data: {
          title: "you have new tag on post",
          body: "new mention",
        },
      });
    }

    await post.save();

    success_response({
      res,
      statusCode: 200,
      data: post,
    });
  };

  //========================= getPosts ============================//
  getPosts = async (req: Request, res: Response, next: NextFunction) => {
    // const posts = await this._postRepo.find({
    //     filter:{
    //         $or:[{availability:AvailabilityEnum.public},
    //             {availability:AvailabilityEnum.onlyMe,createdBy:req.user._id},
    //             {availability:AvailabilityEnum.friends,createdBy:{$in:[...(req.user.friends||[]),req.user._id]}},
    //             {tags:{$in:[req.user._id]}}

    //         ]

    //     }
    // })

    let { page = 1, limit = 2 } = req.query as { page: string; limit: string };

    const { data, meta } = await this._postRepo.paginate({
      limit,
      page,
      search: {
        $or: [
          { availability: AvailabilityEnum.public },
          { availability: AvailabilityEnum.onlyMe, createdBy: req.user._id },
          {
            availability: AvailabilityEnum.friends,
            createdBy: { $in: [...(req.user.friends || []), req.user._id] },
          },
          { tags: { $in: [req.user._id] } },
        ],
      },
    });

    success_response({
      res,
      statusCode: 200,
      data,
    });
  };

  //========================= likes post ============================//

  likePost = async (req: Request, res: Response, next: NextFunction) => {
    const { postId } = req.params;

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
      },
    });

    if (!post) throw new AppError("post not found", 404);

    const isLike = post.likes?.some(
      (id) => id.toString() == req.user._id.toString(),
    );
    const updateQuery = isLike
      ? { $pull: { likes: req.user._id } }
      : { $addToSet: { likes: req.user._id } };

    const data = await this._postRepo.findOneAndUpdate({
      filter: { _id: postId },
      update: updateQuery,
    });

    success_response({
      res,
      statusCode: 200,
      message: isLike ? "unlike" : "like",
    });
  };

  //========================= getSinglePost ============================//
  getSinglePost = async (req: Request, res: Response, next: NextFunction) => {
    const { postId } = req.params;

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
        $or: [
          { availability: AvailabilityEnum.public },
          {
            availability: AvailabilityEnum.onlyMe,
            createdBy: req.user._id,
          },
          {
            availability: AvailabilityEnum.friends,
            createdBy: {
              $in: [...(req.user.friends || []), req.user._id],
            },
          },
          {
            tags: { $in: [req.user._id] },
          },
        ],
      },
    });

    if (!post) {
      throw new AppError("post not found", 404);
    }

    success_response({
      res,
      statusCode: 200,
      data: post,
    });
  };


  //========================= deletePost ============================//
  deletePost = async (req: Request, res: Response, next: NextFunction) => {
    const { postId } = req.params;

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
        createdBy: req.user._id,
      },
    });

    if (!post) {
      throw new AppError("post not found or notAuthorized", 404);
    }

    await this._postRepo.deleteMany({
      filter: {
        _id: postId,
        createdBy: req.user._id,
      },
    });

    await this.s3Service.deleteFiles(post.attachments);

    success_response({
      res,
      statusCode: 200,
      message: "post deleted successfully",
    });
  };
}

export default new PostService();
