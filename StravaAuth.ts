import express from 'express';
import 'dotenv/config';

const strava = require('strava-v3');

const STRAVA_CLIENT_ID = process.env.STRAVA_CLIENT_ID;
const STRAVA_CLIENT_SECRET = process.env.STRAVA_CLIENT_SECRET;
const REDIRECT_URI = 'http://localhost:3000/callback';

async function authorize() {
  const app = express();
  
  return new Promise((resolve, reject) => {
    app.get('/callback', async (req, res) => {
      const code = req.query.code as string;
      
      if (!code) {
        res.send('Authorization failed - no code received');
        reject(new Error('No authorization code received'));
        return;
      }

      try {
        const result = await strava.oauth.getToken(code);
        
        res.send(`
          <h1>Authorization Successful!</h1>
          <p>Add this to your .env file:</p>
          <pre>STRAVA_REFRESH_TOKEN=${result.refresh_token}</pre>
          <p>You can close this window.</p>
        `);
        
        console.log('\n✅ Authorization successful!');
        console.log('\nAdd this to your .env file:');
        console.log(`STRAVA_REFRESH_TOKEN=${result.refresh_token}\n`);
        
        setTimeout(() => {
          server.close();
          resolve(result.refresh_token);
        }, 1000);
      } catch (error) {
        res.send('Authorization failed - error exchanging code');
        reject(error);
      }
    });

    const server = app.listen(3000, () => {
      const authUrl = `https://www.strava.com/oauth/authorize?client_id=${STRAVA_CLIENT_ID}&response_type=code&redirect_uri=${REDIRECT_URI}&approval_prompt=force&scope=activity:write`;
      
      console.log('\n🔗 Visit this URL to authorize:\n');
      console.log(authUrl);
      console.log('\nWaiting for authorization...\n');
    });
  });
}

if (require.main === module) {
  authorize().catch(console.error);
}

export { authorize };
