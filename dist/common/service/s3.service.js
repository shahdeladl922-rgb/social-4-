"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.S3Service = void 0;
const node_crypto_1 = require("node:crypto");
const config_service_1 = require("../../config/config.service");
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const multer_enum_1 = require("../enum/multer.enum");
const node_fs_1 = require("node:fs");
const lib_storage_1 = require("@aws-sdk/lib-storage");
class S3Service {
    client;
    constructor() {
        this.client = new client_s3_1.S3Client({
            region: config_service_1.AWS_REGION,
            credentials: {
                accessKeyId: config_service_1.AWS_ACCESS_KEY,
                secretAccessKey: config_service_1.AWS_SECERT_KEY
            }
        });
    }
    async uploadFile({ ACL = client_s3_1.ObjectCannedACL.private, path = "General", file, store_type = multer_enum_1.Store_Eunm.memory }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket: config_service_1.AWS_BUCKECT_NAME,
            ACL,
            Key: `social_media_app/${path}/${(0, node_crypto_1.randomUUID)()}__${file.originalname}`,
            Body: store_type === multer_enum_1.Store_Eunm.memory ? file.buffer : (0, node_fs_1.createReadStream)(file.path),
            ContentType: file.mimetype
        });
        await this.client.send(command);
        return command.input.Key;
    }
    async uploadLargeFile({ ACL = client_s3_1.ObjectCannedACL.private, path = "General", file, store_type = multer_enum_1.Store_Eunm.disk }) {
        const command = new lib_storage_1.Upload({
            client: this.client,
            params: {
                Bucket: config_service_1.AWS_BUCKECT_NAME,
                ACL,
                Key: `social_media_app/${path}/${(0, node_crypto_1.randomUUID)()}__${file.originalname}`,
                Body: store_type === multer_enum_1.Store_Eunm.memory ? file.buffer : (0, node_fs_1.createReadStream)(file.path),
                ContentType: file.mimetype
            }
        });
        const result = await command.done();
        return result.Key;
    }
    async uploadFiles({ ACL = client_s3_1.ObjectCannedACL.private, path = "General", files, store_type = multer_enum_1.Store_Eunm.disk, isLarge = false }) {
        let keys;
        if (isLarge) {
            keys = await Promise.all(files.map((file) => {
                return this.uploadLargeFile({ file, path, ACL, store_type });
            }));
        }
        else {
            keys = await Promise.all(files.map((file) => {
                return this.uploadFile({ file, path, ACL, store_type });
            }));
        }
        return keys;
    }
    async getFile(key) {
        const command = new client_s3_1.GetObjectCommand({
            Bucket: config_service_1.AWS_BUCKECT_NAME,
            Key: key
        });
        return await this.client.send(command);
    }
    async deleteFile(key) {
        const command = new client_s3_1.DeleteObjectCommand({
            Bucket: config_service_1.AWS_BUCKECT_NAME,
            Key: key
        });
        return await this.client.send(command);
    }
    async getFiles(folderName) {
        const command = new client_s3_1.ListObjectsCommand({
            Bucket: config_service_1.AWS_BUCKECT_NAME,
            Prefix: `social_media_app/${folderName}`
        });
        return await this.client.send(command);
    }
    async deleteFolder(folderName) {
        const { Contents } = await new S3Service().getFiles(folderName);
        const mappedKeys = Contents?.map((k) => {
            return k.Key;
        });
        return await this.deleteFiles(mappedKeys);
    }
    async deleteFiles(keys) {
        const mappedKeys = keys.map((k) => {
            return { Key: k };
        });
        const command = new client_s3_1.DeleteObjectsCommand({
            Bucket: config_service_1.AWS_BUCKECT_NAME,
            Delete: {
                Objects: mappedKeys
            }
        });
        return await this.client.send(command);
    }
    async createSignedUrl({ fileName, path = "General", ContentType, expiresIn = 60 }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket: config_service_1.AWS_BUCKECT_NAME,
            Key: `social_media_app/${path}/${(0, node_crypto_1.randomUUID)()}__${fileName}`,
            ContentType
        });
        const url = await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn });
        return {
            url,
            key: command.input.Key
        };
    }
    async getSignedUrl({ Key, expiresIn = 60, download }) {
        const commend = new client_s3_1.GetObjectCommand({
            Bucket: config_service_1.AWS_BUCKECT_NAME,
            Key,
            ResponseContentDisposition: download ? `attachment;filename="${Key.split("/").pop()}"` : undefined
        });
        const url = await (0, s3_request_presigner_1.getSignedUrl)(this.client, commend, { expiresIn });
        return url;
    }
}
exports.S3Service = S3Service;
