// userId is ALWAYS derived from the Cognito JWT `sub` claim validated by
// the API Gateway JWT authorizer. A userId sent by the frontend is ignored.
export function getUserId(event) {
  const claims = event?.requestContext?.authorizer?.jwt?.claims;
  const sub = claims?.sub;
  return typeof sub === 'string' && sub.length > 0 ? sub : null;
}
