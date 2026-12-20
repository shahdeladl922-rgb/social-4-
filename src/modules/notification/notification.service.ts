import { Types } from "mongoose";
import { notificationRepository } from "../../DB/repository/notificatin.repository";
import { Request, Response, NextFunction } from "express";
import { AppError } from "../../common/utils/globalErrorHandling";
import { success_response } from "../../common/utils/success.response";

class NotificationService {
  private readonly _notificationRepo = new notificationRepository();

  //=========================createNotification ============================//
  createNotification = async ({
    senderId,
    recipientId,
    commentId,
  }: {
    senderId: Types.ObjectId;
    recipientId: Types.ObjectId;
    commentId: Types.ObjectId;
  }) => {
    if (senderId.toString() == recipientId.toString()) {
      return;
    }

    const notification = await this._notificationRepo.create({
      senderId,
      recipientId,
      commentId,
      is_seen: false,
    });

    return notification;
  };

  //========================= getNotifications ============================//
  getNotifications = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    const notifications = await this._notificationRepo.find({
      filter: { recipientId: req.user._id },
      options: {
        populate: [
          {
            path: "senderId",
            select: "fName lName username",
          },
          {
            path: "commentId",
          },
        ],
      },
    });
    success_response({
      res,
      statusCode: 200,
      message: "Notifications fetched successfully",
      data: notifications,
    });
  };

  //========================= getUnseenNotificationsCount ============================//
  getUnseenNotificationsCount = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    const notifications = await this._notificationRepo.find({
      filter: {
        recipientId: req.user._id,
        is_seen: false,
      },
    });

    success_response({
      res,
      statusCode: 200,
      message: "Unseen notifications count",
      data: {
        count: notifications.length,
      },
    });
  };

  //========================= markNotificationAsSeen ============================//
  markNotificationAsSeen = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    const { notificationId } = req.params;

    const notification = await this._notificationRepo.findOneAndUpdate({
      filter: {
        _id: notificationId,
        recipientId: req.user._id,
      },
      update: {
        is_seen: true,
      },
    });

    if (!notification) {
      throw new AppError("Notification not found", 404);
    }

    success_response({
      res,
      statusCode: 200,
      message: "Notification marked as seen",
      data: notification,
    });
  };

  //========================= markAllNotificationsAsSeen ============================//
  markAllNotificationsAsSeen = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    await this._notificationRepo.updateMany({
      filter: {
        recipientId: req.user._id,
        is_seen: false,
      },
      update: {
        is_seen: true,
      },
    });

    success_response({
      res,
      statusCode: 200,
      message: "All notifications marked as seen",
    });
  };

  //========================= deleteNotification ============================//
  deleteNotification = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    const { notificationId } = req.params;

    const notification = await this._notificationRepo.findOneAndDelete({
      filter: {
        _id: notificationId,
        recipientId: req.user._id,
      },
    });

    if (!notification) {
      throw new AppError("Notification not found", 404);
    }

    success_response({
      res,
      statusCode: 200,
      message: "Notification deleted successfully",
    });
  };

  //========================= deleteNotificationsByCommentIds ============================//
  deleteNotificationsByCommentIds = async ({
    commentIds,
  }: {
    commentIds: Types.ObjectId[];
  }) => {
    return await this._notificationRepo.deleteMany({
      filter: {
        commentId: { $in: commentIds },
      },
    });
  };
}

export default new NotificationService();
