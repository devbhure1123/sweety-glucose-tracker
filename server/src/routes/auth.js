import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { z } from "zod";
import { PrismaClient } from "../../generated/prisma/client.ts";
import authMiddleware from "../middleware/auth.js";

const router = Router();
const prisma = new PrismaClient();

const safe = u => ({id:u.id,name:u.name,email:u.email});
const token = u => jwt.sign({id:u.id,email:u.email},process.env.JWT_SECRET,{expiresIn:"7d"});
const otp = () => crypto.randomInt(100000,1000000).toString();
const hash = s => crypto.createHash("sha256").update(s).digest("hex");

async function mail(email,code,subject) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "accept": "application/json",
      "content-type": "application/json",
      "api-key": process.env.BREVO_API_KEY
    },
    body: JSON.stringify({
      sender: { name: "Sweety", email: process.env.BREVO_SENDER_EMAIL },
      to: [{ email }],
      subject,
      htmlContent: `<h2>Sweety</h2><p>Your OTP is:</p><h1>${code}</h1><p>Expires in 10 minutes.</p>`
    })
  });

  const body = await response.text();
  if (!response.ok) throw new Error(`Brevo HTTP ${response.status}: ${body}`);
  return body ? JSON.parse(body) : {};
}
router.post("/signup",async(req,res)=>{
 try{
  const d=z.object({
   name:z.string().trim().min(2).max(60),
   email:z.string().trim().email().transform(v=>v.toLowerCase()),
   password:z.string().min(8).max(72)
  }).parse(req.body);

  if(await prisma.user.findUnique({where:{email:d.email}}))
   return res.status(409).json({message:"Email already registered."});

  const code=otp();
  await prisma.user.create({
   data:{
    ...d,
    password:await bcrypt.hash(d.password,12),
    isVerified:false,
    signupOtp:hash(code),
    signupOtpExpiry:new Date(Date.now()+600000)
   }
  });

  try { await mail(d.email,code,"Verify your Sweety account"); } catch(mailErr) { console.error("BREVO MAIL ERROR:",mailErr); return res.status(502).json({message:"OTP email failed: "+(mailErr.message||String(mailErr))}); }
  res.status(201).json({message:"OTP sent to email.",requiresVerification:true});
 }catch(e){
  console.error(e);
  res.status(e.name==="ZodError"?400:500).json({message:"Signup failed."});
 }
});

router.post("/verify-signup",async(req,res)=>{
 try{
  const d=z.object({
   email:z.string().email().transform(v=>v.toLowerCase()),
   otp:z.string().length(6)
  }).parse(req.body);

  const u=await prisma.user.findUnique({where:{email:d.email}});
  if(!u||u.isVerified||!u.signupOtp||!u.signupOtpExpiry||
     u.signupOtpExpiry<new Date()||u.signupOtp!==hash(d.otp))
   return res.status(400).json({message:"Invalid or expired OTP."});

  const v=await prisma.user.update({
   where:{id:u.id},
   data:{isVerified:true,signupOtp:null,signupOtpExpiry:null}
  });

  res.json({message:"Email verified.",user:safe(v),token:token(v)});
 }catch(e){
  res.status(e.name==="ZodError"?400:500).json({message:"Verification failed."});
 }
});

router.post("/login",async(req,res)=>{
 try{
  const d=z.object({
   email:z.string().trim().email().transform(v=>v.toLowerCase()),
   password:z.string().min(1)
  }).parse(req.body);

  const u=await prisma.user.findUnique({where:{email:d.email}});
  if(!u)
   return res.status(404).json({message:"No account found with this email. Please sign up."});
  if(!await bcrypt.compare(d.password,u.password))
   return res.status(401).json({message:"Incorrect password. Please try again."});

  if(!u.isVerified)
   return res.status(403).json({message:"Please verify your email first."});

  res.json({user:safe(u),token:token(u)});
 }catch(e){
  res.status(e.name==="ZodError"?400:500).json({message:"Login failed."});
 }
});




router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const d = z.object({
      name: z.string().trim().min(2).max(60),
      email: z.string().trim().email().transform(v => v.toLowerCase())
    }).parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: d.email } });
    if (existing && existing.id !== req.user.id)
      return res.status(409).json({ message: "Email is already registered to another account." });

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: d
    });

    res.json({ message: "Profile updated successfully.", user: safe(updated) });
  } catch (e) {
    console.error("PROFILE UPDATE ERROR:", e);
    res.status(e.name === "ZodError" ? 400 : 500).json({ message: "Profile update failed." });
  }
});

router.post("/change-password", authMiddleware, async (req, res) => {
  try {
    const d = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(72)
    }).parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || !await bcrypt.compare(d.currentPassword, user.password)) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { password: await bcrypt.hash(d.newPassword, 12) }
    });

    res.json({ message: "Password changed successfully." });
  } catch (e) {
    res.status(e.name === "ZodError" ? 400 : 500).json({ message: "Password change failed." });
  }
});

router.post("/reset-password",async(req,res)=>{
 try{
  const d=z.object({
   email:z.string().trim().email().transform(v=>v.toLowerCase()),
   otp:z.string().length(6),
   password:z.string().min(8).max(72)
  }).parse(req.body);

  const u=await prisma.user.findUnique({where:{email:d.email}});
  if(!u||!u.resetOtp||!u.resetOtpExpiry||
     u.resetOtpExpiry<new Date()||u.resetOtp!==hash(d.otp))
   return res.status(400).json({message:"Invalid or expired OTP."});

  await prisma.user.update({
   where:{id:u.id},
   data:{
    password:await bcrypt.hash(d.password,12),
    resetOtp:null,
    resetOtpExpiry:null,
    resetToken:null,
    resetTokenExpiry:null
   }
  });

  res.json({message:"Password reset successful."});
 }catch(e){
  res.status(e.name==="ZodError"?400:500).json({message:"Password reset failed."});
 }
});


router.post("/resend-signup-otp", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ message: "Email is required." });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ message: "Account not found." });
    if (user.isVerified) return res.status(400).json({ message: "Email already verified. Please login." });

    const code = otp();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        signupOtp: hash(code),
        signupOtpExpiry: new Date(Date.now() + 600000)
      }
    });

    await mail(email, code, "Verify your Sweety account");
    return res.json({ message: "A new OTP has been sent to your email." });
  } catch (error) {
    console.error("RESEND OTP ERROR:", error);
    return res.status(500).json({ message: "Unable to resend OTP." });
  }
});

export default router;
