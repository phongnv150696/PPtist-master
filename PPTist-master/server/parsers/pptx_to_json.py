import sys
import os
import json
import uuid
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pptx.dml.color import RGBColor
from pptx.util import Pt, Emu

def emu_to_px(emu):
    if emu is None: return 0
    return round(emu / 9525)

def rgb_to_hex(color):
    if hasattr(color, 'rgb') and isinstance(color.rgb, RGBColor):
        return f"#{color.rgb[0]:02x}{color.rgb[1]:02x}{color.rgb[2]:02x}"
    return "#000000"

def get_font_size_from_paragraph(p):
    """Get font size from a paragraph, trying multiple approaches."""
    try:
        if p.font.size:
            return round(p.font.size.pt)
    except:
        pass
    # Try to get from runs
    try:
        for run in p.runs:
            if run.font.size:
                return round(run.font.size.pt)
    except:
        pass
    return None

def get_font_family_from_paragraph(p):
    """Get font family from a paragraph."""
    try:
        if p.font.name:
            return p.font.name
    except:
        pass
    try:
        for run in p.runs:
            if run.font.name:
                return run.font.name
    except:
        pass
    return "Microsoft Yahei"

def get_font_color_from_paragraph(p):
    """Get font color from a paragraph."""
    try:
        if p.font.color and p.font.color.rgb:
            return rgb_to_hex(p.font.color)
    except:
        pass
    try:
        for run in p.runs:
            if run.font.color and run.font.color.rgb:
                return rgb_to_hex(run.font.color)
    except:
        pass
    return None

def is_bold(p):
    """Check if paragraph text is bold."""
    try:
        if p.font.bold:
            return True
    except:
        pass
    try:
        for run in p.runs:
            if run.font.bold:
                return True
    except:
        pass
    return False

def detect_text_type(element, slide_index, total_slides, all_text_elements_in_slide):
    """
    Intelligently detect the textType of a text element based on:
    - Position (top, left)
    - Font size
    - Boldness
    - Content patterns
    - Slide position (first, last, etc.)
    - Element dimensions
    """
    top = element.get("top", 0)
    left = element.get("left", 0)
    width = element.get("width", 0)
    height = element.get("height", 0)
    content = element.get("content", "")
    font_size = element.get("fontSize", 24)
    is_bold_text = element.get("isBold", False)
    shape_name = element.get("name", "").toLowerCase()
    
    # --- MANUAL OVERRIDE VIA SHAPE NAME (PowerPoint Selection Pane) ---
    if "title1" in shape_name: return "title"
    if "title2" in shape_name: return "subTitle"
    if "title3" in shape_name: return "itemTitle"
    if "title" in shape_name and "sub" not in shape_name: return "title"
    if "subtitle" in shape_name or "sub-title" in shape_name or "sub_title" in shape_name: return "subTitle"
    if "content" in shape_name or "body" in shape_name: return "content"
    if "image" in shape_name: return "image"
    if "itemtitle" in shape_name: return "itemTitle"
    if "item" in shape_name: return "item"
    if "number" in shape_name: return "itemNumber"
    try:
        fs = int(font_size.replace("px", ""))
    except:
        fs = 24
    
    area = width * height
    
    # Sort all text elements by top position
    sorted_by_top = sorted(all_text_elements_in_slide, key=lambda e: e.get("top", 0))
    
    # Find this element's position in the sorted list
    try:
        pos_in_slide = sorted_by_top.index(element)
    except ValueError:
        pos_in_slide = -1
    
    # --- COVER SLIDE (first slide) ---
    if slide_index == 0:
        # The top-most large text is the main title
        if pos_in_slide == 0 and (fs >= 28 or area > 50000):
            return "title"
        # Second element is subtitle
        if pos_in_slide == 1:
            return "subTitle"
        # Other elements
        return "item"
    
    # --- END SLIDE (last slide) ---
    if slide_index == total_slides - 1 and total_slides > 1:
        if pos_in_slide == 0 and (fs >= 24 or area > 40000):
            return "title"
        return "item"
    
    # --- CONTENT SLIDES ---
    
    # Rule 1: Top-most element with large font is the title
    if pos_in_slide == 0 and (fs >= 20 or is_bold_text):
        return "title"
    
    # Rule 2: If there's an element significantly higher than others, it's the title
    if pos_in_slide == 0:
        next_top = sorted_by_top[1].get("top", 0) if len(sorted_by_top) > 1 else top + 200
        if next_top - top > 30:  # Significant gap = title
            return "title"
    
    # Rule 3: Elements in the top portion of the slide with large font
    slide_height = 562  # Standard slide height in px
    top_ratio = top / slide_height if slide_height > 0 else 0
    
    if top_ratio < 0.2 and fs >= 18:
        return "title"
    
    # Rule 4: Elements with very large font size (>= 28px) are likely titles
    if fs >= 28:
        return "title"
    
    # Rule 5: Elements with medium font and in the middle area are content
    if 14 <= fs <= 22 and 0.2 <= top_ratio <= 0.7:
        return "content"
    
    # Rule 6: Elements with small font or at the bottom are items
    if fs < 14 or top_ratio > 0.7:
        return "item"
    
    # Rule 7: Large area elements are content
    if area > 80000:
        return "content"
    
    # Rule 8: Medium area elements could be itemTitle or item
    if area > 30000:
        return "itemTitle"
    
    # Default fallback
    return "item"


def parse_pptx(file_path):
    prs = Presentation(file_path)
    slide_width = emu_to_px(prs.slide_width)
    slide_height = emu_to_px(prs.slide_height)
    
    slides_data = []
    
    for i, slide in enumerate(prs.slides):
        elements = []
        # Sort shapes by top position
        sorted_shapes = sorted(slide.shapes, key=lambda s: s.top if hasattr(s, 'top') else 0)
        
        # Try to get slide background color
        bg_color = "#ffffff"
        try:
            if hasattr(slide.background, 'fill') and hasattr(slide.background.fill, 'fore_color'):
                bg_color = rgb_to_hex(slide.background.fill.fore_color)
        except: pass

        text_elements_in_slide = []

        for shape in sorted_shapes:
            element = {
                "id": str(uuid.uuid4()),
                "left": emu_to_px(shape.left),
                "top": emu_to_px(shape.top),
                "width": emu_to_px(shape.width),
                "height": emu_to_px(shape.height),
                "rotate": 0,
                "name": shape.name if hasattr(shape, 'name') else ""
            }
            
            if shape.has_text_frame:
                element["type"] = "text"
                element["content"] = shape.text
                
                # Extract font properties from first paragraph
                font_size = 24
                color = "#000000"
                font_family = "Microsoft Yahei"
                bold = False
                try:
                    if shape.text_frame.paragraphs:
                        p = shape.text_frame.paragraphs[0]
                        fs = get_font_size_from_paragraph(p)
                        if fs:
                            font_size = fs
                        fc = get_font_color_from_paragraph(p)
                        if fc:
                            color = fc
                        ff = get_font_family_from_paragraph(p)
                        if ff:
                            font_family = ff
                        bold = is_bold(p)
                except: pass
                
                element["fontSize"] = f"{font_size}px"
                element["fontFamily"] = font_family
                element["color"] = color
                element["isBold"] = bold
                
                text_elements_in_slide.append(element)
                
            elif shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
                element["type"] = "image"
                element["src"] = "https://via.placeholder.com/800x600?text=Image"
                element["fixedRatio"] = True
            
            elif shape.shape_type == MSO_SHAPE_TYPE.AUTO_SHAPE:
                element["type"] = "shape"
                element["viewBox"] = 200
                element["path"] = "M 0 0 L 200 0 L 200 200 L 0 200 Z"
                try:
                    element["fill"] = rgb_to_hex(shape.fill.fore_color) if hasattr(shape.fill, 'fore_color') else "#eeeeee"
                except: element["fill"] = "#eeeeee"
            
            if "type" in element:
                elements.append(element)

        # Assign textType using intelligent detection
        total_slides = len(prs.slides)
        for el in text_elements_in_slide:
            detected_type = detect_text_type(el, i, total_slides, text_elements_in_slide)
            el["textType"] = detected_type

        # Determine slide type
        slide_type = "content"
        if i == 0: slide_type = "cover"
        elif i == len(prs.slides) - 1: slide_type = "end"
        
        slides_data.append({
            "id": str(uuid.uuid4()),
            "elements": elements,
            "type": slide_type,
            "background": {"type": "solid", "color": bg_color}
        })
        
    return {
        "width": slide_width,
        "height": slide_height,
        "slides": slides_data,
        "theme": {
            "backgroundColor": "#ffffff",
            "themeColor": "#2b579a",
            "fontColor": "#333333",
            "fontName": "Microsoft Yahei"
        }
    }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided"}))
        sys.exit(1)
        
    file_path = sys.argv[1]
    try:
        result = parse_pptx(file_path)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
