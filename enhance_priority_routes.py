"""
Enhance Priority Routes GeoJSON with Excel data and unique colors.

This script:
1. Reads the Priority Routes Excel file
2. Reads the existing priority_routes.geojson
3. Matches routes by name
4. Adds Excel data (Category, Origin, Destination) to GeoJSON properties
5. Generates unique colors for each route (138 distinct HSL colors)
6. Saves as priority_routes_enhanced.geojson
"""
# /// script
# dependencies = [
#   "pandas",
#   "openpyxl",
# ]
# ///

import json
import pandas as pd
from pathlib import Path

def generate_route_color(total_routes, index):
    """Generate distinct HSL color for a route."""
    hue = int((index * 360) / total_routes)
    saturation = 70 + (index % 3) * 5
    lightness = 45 + (index % 3) * 5
    return f"hsl({hue}, {saturation}%, {lightness}%)"

def extract_route_name(folder_path):
    """Extract route name from GeoJSON FolderPath property."""
    parts = folder_path.split('/')
    return '/'.join(parts[2:])  # Remove KMZ prefix and "My Places"

def main():
    # Define file paths
    base_dir = Path(__file__).parent / 'fifaweb'
    excel_path = base_dir / 'data' / 'Priority Routes' / 'Priority Routes List.xlsx'
    geojson_input = base_dir / 'data' / 'Priority Routes' / 'priority_routes.geojson'
    geojson_output = base_dir / 'data' / 'Priority Routes' / 'priority_routes_enhanced.geojson'

    # Read Excel data
    print(f"Reading Excel file: {excel_path}")
    df = pd.read_excel(excel_path)

    # Create lookup dictionary
    route_data = {}
    for _, row in df.iterrows():
        route_name = row['Route Name']
        route_data[route_name] = {
            'category': row['Route_Category'],
            'origin': row['Origin'],
            'destination': row['Destination']
        }

    print(f"Loaded {len(route_data)} routes from Excel")

    # Read GeoJSON
    print(f"Reading GeoJSON file: {geojson_input}")
    with open(geojson_input, 'r', encoding='utf-8') as f:
        geojson = json.load(f)

    print(f"GeoJSON has {len(geojson['features'])} features")

    # Create color map (handle duplicates)
    route_color_map = {}
    color_index = 0

    # Enhance each feature
    matched = 0
    unmatched = []

    for feature in geojson['features']:
        folder_path = feature['properties'].get('FolderPath', '')
        route_name = extract_route_name(folder_path)

        # Match with Excel data
        if route_name in route_data:
            # Add Excel data
            feature['properties']['Route_Category'] = route_data[route_name]['category']
            feature['properties']['Origin'] = route_data[route_name]['origin']
            feature['properties']['Destination'] = route_data[route_name]['destination']
            feature['properties']['RouteName'] = route_name

            # Assign color (same color for duplicate routes)
            if route_name not in route_color_map:
                route_color_map[route_name] = generate_route_color(138, color_index)
                color_index += 1

            feature['properties']['routeColor'] = route_color_map[route_name]
            matched += 1
        else:
            unmatched.append(route_name)
            # Assign fallback color
            feature['properties']['routeColor'] = '#00cc88'

    print(f"Matched {matched} features")
    if unmatched:
        print(f"Unmatched routes: {unmatched}")

    print(f"Generated {len(route_color_map)} unique colors")

    # Save enhanced GeoJSON
    print(f"Writing enhanced GeoJSON to: {geojson_output}")
    with open(geojson_output, 'w', encoding='utf-8') as f:
        json.dump(geojson, f, indent=2)

    print("Done! Enhanced GeoJSON created successfully.")
    print(f"\nSummary:")
    print(f"  - Total features: {len(geojson['features'])}")
    print(f"  - Matched routes: {matched}")
    print(f"  - Unique colors: {len(route_color_map)}")
    print(f"  - Output file: {geojson_output}")

if __name__ == '__main__':
    main()
