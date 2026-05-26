import re
from typing import Any

from loguru import logger
from markdown_it import MarkdownIt
from markdown_it.token import Token

from messaging.models import (
    MessageContentBlock,
    MessageMetadata,
    MessagingResponse,
    TextContentBlock,
)


def render_telegram_markdown(text: str) -> str:
    """Render markdown to Telegram HTML format."""
    # This is a simplified version for now
    # Telegram supports a subset of HTML: <b>, <i>, <code>, <pre>, <a>
    
    # Escape HTML special characters
    html = text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    
    # Bold
    html = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', html)
    # Italic
    html = re.sub(r'\*(.*?)\*', r'<i>\1</i>', html)
    # Code
    html = re.sub(r'`(.*?)`', r'<code>\1</code>', html)
    # Links
    html = re.sub(r'\[(.*?)\]\((.*?)\)', r'<a href="\2">\1</a>', html)
    
    return html
