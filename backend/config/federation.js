const { getVercelOidcToken } = require('@vercel/oidc');
const { GoogleAuth, IdentityPoolClient } = require('google-auth-library');

const projectId = 'quizsam-59941';
const provider = 'projects/921874517357/locations/global/workloadIdentityPools/quizscan-vercel/providers/vercel-production';
const serviceAccount = 'quizscan-runtime@quizsam-59941.iam.gserviceaccount.com';

function federation(environment, getToken = getVercelOidcToken) {
  if (environment !== 'production') throw new Error('Production identity unavailable');
  // Ask Vercel for the current request's identity whenever Google refreshes.
  const client = new IdentityPoolClient({
    type: 'external_account',
    audience: '//iam.googleapis.com/' + provider,
    subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
    token_url: 'https://sts.googleapis.com/v1/token',
    service_account_impersonation_url:
      'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/' + serviceAccount + ':generateAccessToken',
    subject_token_supplier: { getSubjectToken: () => getToken() },
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  return {
    auth: new GoogleAuth({ projectId, authClient: client }),
    credential: {
      async getAccessToken() {
        const { token } = await client.getAccessToken();
        const seconds = Math.floor((client.credentials.expiry_date - Date.now()) / 1000);
        if (!token || !(seconds > 0)) throw new Error('No valid runtime credential');
        return { access_token: token, expires_in: seconds };
      },
    },
  };
}

module.exports = { federation, projectId };
