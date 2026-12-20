
import { randomUUID } from 'node:crypto';
import { AWS_ACCESS_KEY, AWS_BUCKECT_NAME, AWS_REGION, AWS_SECERT_KEY } from '../../config/config.service';
import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    ObjectCannedACL,
    ListObjectsCommand,
    DeleteObjectCommand,
    DeleteObjectsCommand
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Store_Eunm } from '../enum/multer.enum';
import {createReadStream} from "node:fs"
import { Upload } from '@aws-sdk/lib-storage';


export class S3Service {

    private readonly client:S3Client

    constructor(){
        this.client= new S3Client({
            region:AWS_REGION,
            credentials:{
                accessKeyId:AWS_ACCESS_KEY,
                secretAccessKey:AWS_SECERT_KEY
            }
        })
    }

async uploadFile({
    ACL = ObjectCannedACL.private,
    path = "General",
    file,
    store_type = Store_Eunm.memory
}:{
   ACL?: ObjectCannedACL,
   path?: string,
   file:Express.Multer.File,
   store_type?:Store_Eunm
}){
    const command  = new PutObjectCommand({
        Bucket: AWS_BUCKECT_NAME,
        ACL,
        Key: `social_media_app/${path}/${randomUUID()}__${file.originalname}`,
        Body:store_type===Store_Eunm.memory?file.buffer:createReadStream(file.path),
        ContentType: file.mimetype
    })

    await this.client.send(command);
    return command.input.Key
}


async uploadLargeFile({
    ACL = ObjectCannedACL.private,
    path = "General",
    file,
    store_type = Store_Eunm.disk
}:{
   ACL?: ObjectCannedACL,
   path?: string,
   file:Express.Multer.File,
   store_type?:Store_Eunm
}){
    const command  = new Upload({
       client:this.client,
       params:{
         Bucket: AWS_BUCKECT_NAME,
        ACL,
        Key: `social_media_app/${path}/${randomUUID()}__${file.originalname}`,
        Body:store_type===Store_Eunm.memory?file.buffer:createReadStream(file.path),
        ContentType: file.mimetype
       }
    })

   const result =await command.done();
   return result.Key
}


async uploadFiles({
    ACL = ObjectCannedACL.private,
    path = "General",
    files,
    store_type = Store_Eunm.disk,
    isLarge = false
}:{
   ACL?: ObjectCannedACL,
   path?: string,
   files:Express.Multer.File[],
   store_type?:Store_Eunm,
   isLarge?:boolean
}){
    let keys
    if (isLarge) {
        keys = await Promise.all(files.map((file)=>{
            return this.uploadLargeFile({file,path,ACL,store_type})
        }))
    }else{
          keys = await Promise.all(files.map((file)=>{
            return this.uploadFile({file,path,ACL,store_type})
        }))
    }
    return keys
}

async getFile(key: string) {
    const command = new GetObjectCommand({
        Bucket: AWS_BUCKECT_NAME,
        Key: key
    });

    return await this.client.send(command);
}

async deleteFile(key: string) {
    const command = new DeleteObjectCommand({
        Bucket: AWS_BUCKECT_NAME,
        Key: key
    });

    return await this.client.send(command);
}
async getFiles(folderName: string) {
    const command = new ListObjectsCommand({
        Bucket: AWS_BUCKECT_NAME,
        Prefix: `social_media_app/${folderName}`
    });

    return await this.client.send(command);
}

async deleteFolder(folderName: string) {
const {Contents}= await new S3Service().getFiles(folderName)
    const mappedKeys = Contents?.map((k)=>{
        return k.Key
    })

    return await this.deleteFiles(mappedKeys as string[]);
}

async deleteFiles(keys: string[]) {

    const mappedKeys = keys.map((k)=>{
        return {Key:k}
    })
    const command = new DeleteObjectsCommand({
        Bucket: AWS_BUCKECT_NAME,
        Delete: {
            Objects:mappedKeys
        }
    });

    return await this.client.send(command);
}

async createSignedUrl({
    fileName,
    path = "General",
    ContentType,
    expiresIn = 60
}: {
    fileName: string;
    path?: string;
    ContentType: string;
    expiresIn?: number;
}) {
    const command = new PutObjectCommand({
        Bucket: AWS_BUCKECT_NAME,
        Key: `social_media_app/${path}/${randomUUID()}__${fileName}`,
        ContentType
    });

    const url = await getSignedUrl(this.client, command, { expiresIn });

    return {
        url,
        key: command.input.Key
    };
}
 async getSignedUrl({
    Key,
    expiresIn=60,
    download
}:{
Key:string,
expiresIn?:number,
download?:string|undefined
 }){
    const commend = new GetObjectCommand({
        Bucket:AWS_BUCKECT_NAME,
        Key,
        ResponseContentDisposition: download ? `attachment;filename="${Key.split("/").pop()}"`: undefined
    })
       const url = await getSignedUrl(this.client,commend,{expiresIn});
        return url
 }


}