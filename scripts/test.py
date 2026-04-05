from system import (
    save_company, save_insight, save_campaign, save_message,
    get_full_data, count_leads,
    generate_insight, save_company_data
)

import csv
import json

if __name__ == "__main__":

    # Step 1: Create generic company (placeholder)
    company_id = save_company("Unknown Company", "Unknown")

    # Step 2: Read CSV and combine ALL data
    all_data = []

    with open("sales_outreach_data.csv", newline='', encoding='utf-8') as file:
        reader = csv.DictReader(file)

        for row in reader:
            all_data.append(row)

    # Convert full dataset to JSON string
    data = json.dumps(all_data)

    # Step 3: Store raw data in DB
    save_company_data(company_id, data)

    # Step 4: AI Analysis (ONLY ONCE)
    problem, recommendation = generate_insight(data)

    # Step 5: Save insight
    save_insight(company_id, problem, recommendation)

    # Step 6: Create campaign
    campaign_id = save_campaign(
        "Unknown Company",
        "website.com",
        "Unknown",
        problem
    )

    # Step 7: Generate message
    message = f"""
Hi,

After analyzing your business data, we identified:

Problem:
{problem}

Recommendation:
{recommendation}

We would love to help you improve this.

Regards,
AI Outreach System
"""

    # Step 8: Save message
    save_message(campaign_id, message)

    print("CSV Data Processed Successfully ✅\n")

    # Step 9: Display ONLY latest result
    data = get_full_data()

    if data:
        row = data[-1]

        print("Company:", row[0] if row[0] else "N/A")
        print("Lead:", row[1] if row[1] else "N/A")
        print("Message:", row[2])
        print("Response:", row[3])  # will be None (correct)

    print("\nTotal Leads:", count_leads()[0])