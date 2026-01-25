import * as fs from 'fs';
import 'dotenv/config';
const strava = require('strava-v3');

const STRAVA_CLIENT_ID = process.env.STRAVA_CLIENT_ID;
const STRAVA_CLIENT_SECRET = process.env.STRAVA_CLIENT_SECRET;
const STRAVA_REFRESH_TOKEN = process.env.STRAVA_REFRESH_TOKEN;

interface IStravaTokenResponse {
  access_token: string;
}

interface IStravaUploadParameters {
  name: string;
  description: string;
  data_type: string;
}

export const getAccessToken = async (): Promise<IStravaTokenResponse> => {
  try {
    const result = await strava.oauth.refreshToken(STRAVA_REFRESH_TOKEN);
    return { access_token: result.access_token };
  } catch (error) {
    console.error(`Failed to get access token: ${error} ❌`);
    throw error;
  }
};

export async function uploadTcxFile(
  accessToken: string,
  filePath: string,
  data: IStravaUploadParameters
): Promise<any> {
  try {
    const result = await strava.uploads.post({
      access_token: accessToken,
      file: filePath,
      data_type: data.data_type,
      name: data.name,
      description: data.description,
    });
    return result;
  } catch (error) {
    console.error(`Failed to upload TCX file: ${error} ❌`);
    throw error;
  }
}