import { v2 as cloudinary } from 'cloudinary';

// Cloudinary stores our images; MongoDB only keeps their address (imageUrl).
//
// The keys come from server/.env, NEVER from the website: anyone can read the
// browser's code, and with the secret they could upload to our account.
// The package reads CLOUDINARY_URL by itself:
//   CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
// or the three separate values below.
if (!process.env.CLOUDINARY_URL && process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}
cloudinary.config({ secure: true }); // always https addresses

// A teammate without Cloudinary keys can still run everything except image posts.
export function isCloudinaryReady() {
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  return Boolean(cloud_name && api_key && api_secret);
}

// Sends an image (its bytes, from multer) to Cloudinary.
// Returns { url, publicId }: the address to show, and the id to delete it later.
export function uploadImage(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'reddit-clone/posts', resource_type: 'image' },
      (err, result) => {
        if (err) reject(err);
        else resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer); // push the bytes in, then say "that's all"
  });
}

// Deletes an image from Cloudinary (used to clean up when saving the post fails).
export async function deleteImage(publicId) {
  if (publicId) await cloudinary.uploader.destroy(publicId);
}
