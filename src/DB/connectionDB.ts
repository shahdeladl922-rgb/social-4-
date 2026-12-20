import mongoose from "mongoose"
import { DB_URL } from "../config/config.service"




const connectionDB = async ()=>{

    await mongoose.connect(DB_URL)
    .then(()=>{
        console.log("db connected successfully............😍");
    })
    .catch(()=>{
        console.log("db connected failed..........😒");   
    })
}


export default connectionDB