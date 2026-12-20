"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const firebase_admin_1 = require("firebase-admin");
const messaging_1 = require("firebase-admin/messaging");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
// impot x from "../../config/social-app1-fc60f-firebase-adminsdk-fbsvc-0b1c714cf1.json"
class NotificationSevice {
    client;
    constructor() {
        this.client = (0, firebase_admin_1.initializeApp)({
            credential: (0, firebase_admin_1.cert)(JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.join)(__dirname, "../../config/social-app1-fc60f-firebase-adminsdk-fbsvc-0b1c714cf1.json"))))
        });
    }
    async sendNotification({ tokens, data }) {
        return await (0, messaging_1.getMessaging)(this.client).sendEachForMulticast({
            tokens,
            data
        });
    }
}
exports.default = new NotificationSevice();
