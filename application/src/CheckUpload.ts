import 'dotenv/config';
const strava = require('strava-v3');

const STRAVA_REFRESH_TOKEN = process.env.STRAVA_REFRESH_TOKEN;

async function checkUploadStatus(uploadId: string) {
  try {
    const tokenResult = await strava.oauth.refreshToken(STRAVA_REFRESH_TOKEN);
    const accessToken = tokenResult.access_token;

    return new Promise((resolve, reject) => {
      strava.uploads._check(
        { access_token: accessToken, id: uploadId },
        (err: any, status: any) => {
          if (err) {
            reject(err);
            return;
          }

          console.log('\nUpload Status:');
          console.log('ID:', status.id);
          console.log('Status:', status.status);
          console.log('Error:', status.error || 'None');
          console.log('Activity ID:', status.activity_id || 'Not yet created');

          if (status.activity_id) {
            console.log(`\n✅ Activity created! View at: https://www.strava.com/activities/${status.activity_id}`);
          } else if (status.error) {
            console.log('\n❌ Upload failed:', status.error);
          } else {
            console.log('\n⏳ Still processing...');
          }

          resolve(status);
        }
      );
    });
  } catch (error) {
    console.error('Failed to check upload status:', error);
    throw error;
  }
}

if (require.main === module) {
  const uploadId = process.argv[2];
  if (!uploadId) {
    console.error('Usage: ts-node CheckUpload.ts <upload_id>');
    process.exit(1);
  }
  checkUploadStatus(uploadId);
}

export { checkUploadStatus };
