import { Multer_Enum, Store_Eunm } from "../enum/multer.enum";
import multer from "multer";
import { randomUUID } from "node:crypto";
import {tmpdir} from "node:os"
import { AppError } from "../utils/globalErrorHandling";

export const multer_cloud = ({
    customTypes=Multer_Enum.images,
    store_type = Store_Eunm.memory
}:{
    customTypes?:string[],
    store_type?:Store_Eunm
}) =>{
    const storage = store_type === Store_Eunm.memory ?
    multer.memoryStorage():
    multer.diskStorage({
        destination:tmpdir(),
           filename: (req, file, cb) => {
            console.log(file);
            cb(null, randomUUID() + "__" + file.originalname)
        }
    });
    function fileFilter(req:Express.Request, file:Express.Multer.File,cb:multer.FileFilterCallback){
            if (customTypes.includes(file.mimetype)) {
            cb(null,true)
        } else {
            cb(new AppError('inValid file'))
        }
    }
    const upload = multer({ storage, fileFilter });
    return upload;
    }
