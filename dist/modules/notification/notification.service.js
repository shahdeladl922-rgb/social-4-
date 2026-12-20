"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const notificatin_repository_1 = require("../../DB/repository/notificatin.repository");
const globalErrorHandling_1 = require("../../common/utils/globalErrorHandling");
const success_response_1 = require("../../common/utils/success.response");
class NotificationService {
    _notificationRepo = new notificatin_repository_1.notificationRepository();
    //=========================createNotification ============================//
    createNotification = async ({ senderId, recipientId, commentId, }) => {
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
    getNotifications = async (req, res, next) => {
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
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Notifications fetched successfully",
            data: notifications,
        });
    };
    //========================= getUnseenNotificationsCount ============================//
    getUnseenNotificationsCount = async (req, res, next) => {
        const notifications = await this._notificationRepo.find({
            filter: {
                recipientId: req.user._id,
                is_seen: false,
            },
        });
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Unseen notifications count",
            data: {
                count: notifications.length,
            },
        });
    };
    //========================= markNotificationAsSeen ============================//
    markNotificationAsSeen = async (req, res, next) => {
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
            throw new globalErrorHandling_1.AppError("Notification not found", 404);
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Notification marked as seen",
            data: notification,
        });
    };
    //========================= markAllNotificationsAsSeen ============================//
    markAllNotificationsAsSeen = async (req, res, next) => {
        await this._notificationRepo.updateMany({
            filter: {
                recipientId: req.user._id,
                is_seen: false,
            },
            update: {
                is_seen: true,
            },
        });
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "All notifications marked as seen",
        });
    };
    //========================= deleteNotification ============================//
    deleteNotification = async (req, res, next) => {
        const { notificationId } = req.params;
        const notification = await this._notificationRepo.findOneAndDelete({
            filter: {
                _id: notificationId,
                recipientId: req.user._id,
            },
        });
        if (!notification) {
            throw new globalErrorHandling_1.AppError("Notification not found", 404);
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Notification deleted successfully",
        });
    };
    //========================= deleteNotificationsByCommentIds ============================//
    deleteNotificationsByCommentIds = async ({ commentIds, }) => {
        return await this._notificationRepo.deleteMany({
            filter: {
                commentId: { $in: commentIds },
            },
        });
    };
}
exports.default = new NotificationService();
