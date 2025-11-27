import random
import string

PREFIX = "cutin"


def generate_short_code(length: int = 7) -> str:
    """
    Generate a random short code using URL-safe characters with 'cutin' prefix.
    
    Args:
        length: The length of the random part to generate (default: 7)
    
    Returns:
        A random string prefixed with 'cutin' containing letters and digits
        Example: 'cutinq7dh92'
    """
    characters = string.ascii_letters + string.digits
    random_part = ''.join(random.choices(characters, k=length))
    return f"{PREFIX}{random_part}"


def strip_prefix(code: str) -> str:
    """
    Remove the 'cutin' prefix from a code if present.
    
    This allows the redirect endpoint to accept URLs whether the client
    passes the prefixed code (cutinq7dh92) or the raw code (q7dh92).
    
    Args:
        code: The code to strip the prefix from
    
    Returns:
        The code without the 'cutin' prefix
    """
    if code.startswith(PREFIX):
        return code[len(PREFIX):]
    return code


def normalize_url(long_url: str) -> str:
    """
    Normalize a URL by ensuring it has a proper scheme.
    
    If the URL doesn't start with http:// or https://, 
    it will be prefixed with https://.
    
    Args:
        long_url: The URL to normalize
    
    Returns:
        The normalized URL with a proper scheme
    """
    if not long_url.startswith(('http://', 'https://')):
        return f'https://{long_url}'
    return long_url
