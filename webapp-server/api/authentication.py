import jwt
import requests
import logging
from django.conf import settings
from django.contrib.auth.models import User
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from django.core.cache import cache

logger = logging.getLogger(__name__)


class KeycloakAuthentication(BaseAuthentication):
    """
    Custom authentication backend for validating Keycloak JWT tokens.
    This class validates JWT tokens issued by Keycloak and creates/updates
    Django users based on the token claims.
    """
    
    def authenticate(self, request):
        """
        Authenticate the request using Keycloak JWT token.
        
        Returns:
            tuple: (user, token) if authentication successful, None otherwise
        """
        auth_header = request.META.get('HTTP_AUTHORIZATION')
        if not auth_header:
            logger.debug("🔍 No Authorization header found")
            return None

        try:
            token_type, token = auth_header.split()
            if token_type != 'Bearer':
                logger.debug(f"🔍 Invalid token type: {token_type}")
                return None
        except ValueError:
            logger.debug("🔍 Invalid Authorization header format")
            return None

        logger.info(f"🎫 Received Bearer token (length: {len(token)})")
        logger.debug(f"🎫 Token: {token[:50]}...{token[-10:]}")

        try:
            # Get public keys from Keycloak (with caching)
            public_keys = self._get_keycloak_public_keys()
            
            # Decode token header to get the key ID
            unverified_header = jwt.get_unverified_header(token)
            kid = unverified_header.get('kid')
            logger.info(f"🔑 Token key ID (kid): {kid}")
            
            if not kid:
                raise AuthenticationFailed('Token header missing key ID (kid).')
            
            public_key = public_keys.get(kid)
            if not public_key:
                logger.error(f"🚨 Public key not found for kid: {kid}")
                logger.error(f"🚨 Available keys: {list(public_keys.keys())}")
                raise AuthenticationFailed(f'Public key not found for key ID: {kid}')

            # First decode without verification to see the claims
            unverified_payload = jwt.decode(token, options={"verify_signature": False})
            logger.info(f"📋 Token claims (unverified):")
            logger.info(f"   - Issuer (iss): {unverified_payload.get('iss')}")
            logger.info(f"   - Audience (aud): {unverified_payload.get('aud')}")
            logger.info(f"   - Subject (sub): {unverified_payload.get('sub')}")
            logger.info(f"   - Username: {unverified_payload.get('preferred_username')}")
            logger.info(f"   - Email: {unverified_payload.get('email')}")
            logger.info(f"   - Expires: {unverified_payload.get('exp')}")
            
            # Show expected values
            logger.info(f"⚙️ Django settings:")
            logger.info(f"   - Expected issuer: {settings.SIMPLE_JWT['ISSUER']}")
            logger.info(f"   - Expected audience: {settings.SIMPLE_JWT['AUDIENCE']}")
            logger.info(f"   - Algorithm: {settings.SIMPLE_JWT['ALGORITHM']}")
            
            # Compare values
            token_issuer = unverified_payload.get('iss')
            expected_issuer = settings.SIMPLE_JWT['ISSUER']
            if token_issuer != expected_issuer:
                logger.error(f"🚨 ISSUER MISMATCH:")
                logger.error(f"   - Token issuer: '{token_issuer}'")
                logger.error(f"   - Expected issuer: '{expected_issuer}'")
            
            token_audience = unverified_payload.get('aud')
            expected_audience = settings.SIMPLE_JWT['AUDIENCE']
            if token_audience != expected_audience:
                logger.error(f"🚨 AUDIENCE MISMATCH:")
                logger.error(f"   - Token audience: '{token_audience}'")
                logger.error(f"   - Expected audience: '{expected_audience}'")

            # Now decode and verify the token
            logger.info(f"🔐 Starting token verification...")
            decoded_token = jwt.decode(
                token,
                public_key,
                algorithms=[settings.SIMPLE_JWT['ALGORITHM']],
                audience=settings.SIMPLE_JWT['AUDIENCE'],
                issuer=settings.SIMPLE_JWT['ISSUER'],
                options={
                    'verify_signature': True,
                    'verify_exp': True,
                    'verify_aud': True,
                    'verify_iss': True
                }
            )
            logger.info(f"✅ Token verification successful!")

            # Create or update Django user based on token claims
            user = self._get_or_create_user(decoded_token)
            
            logger.info(f"Successfully authenticated user: {user.username}")
            return (user, token)

        except jwt.ExpiredSignatureError as e:
            logger.error(f"🚨 Token expired: {e}")
            raise AuthenticationFailed('Token expired.')
        except jwt.InvalidAudienceError as e:
            logger.error(f"🚨 Invalid audience in token: {e}")
            logger.error(f"🚨 This means the 'aud' claim in the token doesn't match SIMPLE_JWT['AUDIENCE']")
            raise AuthenticationFailed('Invalid audience.')
        except jwt.InvalidIssuerError as e:
            logger.error(f"🚨 Invalid issuer in token: {e}")
            logger.error(f"🚨 This means the 'iss' claim in the token doesn't match SIMPLE_JWT['ISSUER']")
            raise AuthenticationFailed('Invalid issuer.')
        except jwt.InvalidTokenError as e:
            logger.error(f"🚨 Invalid token: {e}")
            raise AuthenticationFailed(f'Invalid token: {e}')
        except requests.exceptions.RequestException as e:
            logger.error(f"🚨 Failed to fetch Keycloak public keys: {e}")
            raise AuthenticationFailed('Unable to verify token - authentication service unavailable.')
        except Exception as e:
            logger.error(f"🚨 Unexpected authentication error: {e}")
            logger.error(f"🚨 Error type: {type(e).__name__}")
            import traceback
            logger.error(f"🚨 Traceback: {traceback.format_exc()}")
            raise AuthenticationFailed('Authentication failed.')

    def _get_keycloak_public_keys(self):
        """
        Fetch and cache Keycloak public keys from JWKS endpoint.
        
        Returns:
            dict: Dictionary mapping key IDs to public keys
        """
        cache_key = 'keycloak_jwks_data'
        jwks_data = cache.get(cache_key)
        
        if jwks_data is None:
            jwks_url = settings.SIMPLE_JWT['JWK_URL']
            logger.debug(f"Fetching public keys from: {jwks_url}")
            
            response = requests.get(jwks_url, timeout=10)
            response.raise_for_status()
            
            jwks_data = response.json()
            
            # Cache the raw JWKS data for 1 hour (this is serializable)
            cache.set(cache_key, jwks_data, 3600)
            logger.debug(f"Cached JWKS data with {len(jwks_data.get('keys', []))} keys")
        
        # Convert JWK data to public keys on each request (not cached)
        public_keys = {}
        for jwk in jwks_data.get('keys', []):
            kid = jwk.get('kid')
            if kid:
                try:
                    public_key = jwt.algorithms.RSAAlgorithm.from_jwk(jwk)
                    public_keys[kid] = public_key
                except Exception as e:
                    logger.warning(f"Failed to parse JWK for kid {kid}: {e}")
        
        return public_keys

    def _get_or_create_user(self, decoded_token):
        """
        Get or create Django user based on JWT token claims.
        
        Args:
            decoded_token (dict): Decoded JWT token claims
            
        Returns:
            User: Django user instance
        """
        # Extract user information from token
        username = decoded_token.get('preferred_username') or decoded_token.get('sub')
        email = decoded_token.get('email', '')
        first_name = decoded_token.get('given_name', '')
        last_name = decoded_token.get('family_name', '')
        
        if not username:
            raise AuthenticationFailed('Username claim not found in token.')

        try:
            # Try to get existing user
            user = User.objects.get(username=username)
            
            # Update user information if it has changed
            updated = False
            if user.email != email:
                user.email = email
                updated = True
            if user.first_name != first_name:
                user.first_name = first_name
                updated = True
            if user.last_name != last_name:
                user.last_name = last_name
                updated = True
                
            if updated:
                user.save()
                logger.debug(f"Updated user information for: {username}")
                
        except User.DoesNotExist:
            # Create new user
            user = User.objects.create_user(
                username=username,
                email=email,
                first_name=first_name,
                last_name=last_name
            )
            logger.info(f"Created new user: {username}")
        
        return user
