import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const endpoint = process.env.S3_ENDPOINT || process.env.ENDPOINT || "";
const bucket = process.env.S3_BUCKET || process.env.BUCKET || "";
const region = process.env.S3_REGION || process.env.REGION || "auto";
const accessKeyId =
  process.env.S3_ACCESS_KEY_ID || process.env.ACCESS_KEY_ID || "";
const secretAccessKey =
  process.env.S3_SECRET_ACCESS_KEY || process.env.SECRET_ACCESS_KEY || "";

export function isBucketConfigured(): boolean {
  return Boolean(endpoint && bucket && accessKeyId && secretAccessKey);
}

export function getBucketInfo() {
  return {
    configured: isBucketConfigured(),
    endpoint: endpoint || "https://t3.storageapi.dev",
    bucket: bucket || "nafzone-media",
    region,
  };
}

function getS3Client(): S3Client {
  return new S3Client({
    region,
    endpoint,
    forcePathStyle: false,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export async function uploadMediaToBucket(params: {
  buffer: Buffer;
  contentType: string;
  fileName: string;
}): Promise<{ key: string; url: string; storage: "railway-bucket" | "inline-data-url" }> {
  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `posts/${Date.now()}-${safeName}`;

  if (!isBucketConfigured()) {
    const base64 = params.buffer.toString("base64");
    return {
      key,
      url: `data:${params.contentType};base64,${base64}`,
      storage: "inline-data-url",
    };
  }

  const s3 = getS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: params.buffer,
      ContentType: params.contentType,
    })
  );

  // Use our internal proxy route /api/media?key=... so private Railway Buckets render seamlessly
  return {
    key,
    url: `/api/media?key=${encodeURIComponent(key)}`,
    storage: "railway-bucket",
  };
}

export async function getMediaSignedUrl(key: string): Promise<string | null> {
  if (!isBucketConfigured()) return null;
  const s3 = getS3Client();
  const cmd = new GetObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(s3, cmd, { expiresIn: 3600 });
}

export async function listBucketObjects(maxKeys = 20) {
  if (!isBucketConfigured()) {
    return { configured: false, objects: [] };
  }
  const s3 = getS3Client();
  const res = await s3.send(
    new ListObjectsV2Command({ Bucket: bucket, MaxKeys: maxKeys })
  );
  return {
    configured: true,
    bucket,
    objects: (res.Contents || []).map((obj) => ({
      key: obj.Key,
      size: obj.Size,
      lastModified: obj.LastModified,
    })),
  };
}
