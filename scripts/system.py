import mysql.connector

conn=mysql.connector.connect(
    host="localhost",
    user="root",
    password="",
    database="fitness_city_ai"
)

print("Connected Successfully")

def save_campaign(company_name,url,summary,problem):
    cursor = conn.cursor()

    query="""
    INSERT INTO campaigns (company_name, url, summary, problem)
    VALUES (%s, %s, %s, %s)
    """
    values=(company_name, url, summary, problem)
    cursor.execute(query,values)
    conn.commit()
    return cursor.lastrowid



def save_message(campaign_id, message):
    cursor = conn.cursor()
    
    query = """
    INSERT INTO messages (campaign_id, message, status)
    VALUES (%s, %s, %s)
    """
    
    values = (campaign_id, message, "generated")
    
    cursor.execute(query, values)
    conn.commit()
    return cursor.lastrowid



def save_lead(name, email, company):
    cursor = conn.cursor()
    cursor.execute("SELECT lead_id FROM leads WHERE email = %s", (email,))
    existing = cursor.fetchone()
    
    if existing:
        return existing[0]
    query = """
    INSERT INTO leads (name, email, company, status)
    VALUES (%s, %s, %s, %s)
    """
    
    values = (name, email, company, "new")
    
    cursor.execute(query, values)
    conn.commit()
    
    return cursor.lastrowid

def campaign_lead(campaign_id, lead_id):
    cursor = conn.cursor(buffered=True)

    # check if already exists
    cursor.execute("""
        SELECT id FROM campaign_leads 
        WHERE campaign_id = %s AND lead_id = %s
    """, (campaign_id, lead_id))

    if cursor.fetchone():
        return  # already exists

    query = """
    INSERT INTO campaign_leads (campaign_id, lead_id, status)
    VALUES (%s, %s, %s)
    """
    
    values = (campaign_id, lead_id, "contacted")
    cursor.execute(query, values)
    conn.commit()


def save_response(lead_id, message_id, response_text, sentiment):
    cursor = conn.cursor()
    query = """
    INSERT INTO responses (lead_id, message_id, response_text, sentiment)
    VALUES (%s, %s, %s, %s)
    """
    values = (lead_id, message_id, response_text, sentiment)
    cursor.execute(query, values)
    conn.commit()

def get_full_data():
    cursor = conn.cursor(buffered=True)
    
    query = """
    SELECT 
        c.company_name,
        l.name,
        m.message,
        r.response_text
    FROM campaigns c
    JOIN campaign_leads cl ON c.campaign_id = cl.campaign_id
    JOIN leads l ON cl.lead_id = l.lead_id
    JOIN messages m ON m.message_id = (
        SELECT MAX(m2.message_id)
        FROM messages m2
        WHERE m2.campaign_id = c.campaign_id
    )
    LEFT JOIN responses r ON r.message_id = m.message_id
    """
    
    cursor.execute(query)
    
    return cursor.fetchall()

def count_leads():
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM leads")
    return cursor.fetchone()

def count_responses():
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM responses")
    return cursor.fetchone()
    
def save_company(name, industry):
    cursor = conn.cursor()

    cursor.execute("SELECT id FROM companies WHERE name = %s", (name,))
    existing = cursor.fetchone()

    if existing:
        return existing[0]

    cursor.close()   # ✅ CLOSE OLD CURSOR

    cursor = conn.cursor()  # ✅ NEW CURSOR

    query = "INSERT INTO companies (name, industry) VALUES (%s, %s)"
    values = (name, industry)

    cursor.execute(query, values)
    conn.commit()

    return cursor.lastrowid

def save_insight(company_id, problem, recommendation):
    cursor = conn.cursor()
    
    query = """
    INSERT INTO insights (company_id, problem, recommendation)
    VALUES (%s, %s, %s)
    """
    
    values = (company_id, problem, recommendation)
    
    cursor.execute(query, values)
    conn.commit()

def get_insight(company_id):
    cursor = conn.cursor()
    
    query = "SELECT problem, recommendation FROM insights WHERE company_id = %s"
    cursor.execute(query, (company_id,))
    
    return cursor.fetchone()



import requests

import requests

def generate_insight(data):

    url = "https://openrouter.ai/api/v1/chat/completions"

    headers = {
        "Authorization": "Bearer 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",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost",   # ✅ REQUIRED
        "X-Title": "AI Outreach System"       # ✅ OPTIONAL but recommended
}
    

    prompt = f"""
Analyze this company data:
{data}

Respond ONLY in this format:
Problem: one line
Recommendation: one line
"""

    payload = {
        "model": "openrouter/auto",
        "messages": [
            {"role": "user", "content": prompt}
        ]
    }

    response = requests.post(url, headers=headers, json=payload)

    result = response.json()

    # ✅ Handle API errors safely
    if "choices" not in result:
        print("API ERROR:", result)
        return "No problem detected", "No recommendation available"

    output = result["choices"][0]["message"]["content"]

    lines = output.split("\n")

    problem = lines[0].replace("Problem:", "").strip()
    recommendation = lines[1].replace("Recommendation:", "").strip()

    return problem, recommendation

    
def save_company_data(company_id, data):
    cursor = conn.cursor()
    
    query = """
    INSERT INTO company_data (company_id, raw_text)
    VALUES (%s, %s)
    """
    
    cursor.execute(query, (company_id, data))
    conn.commit()
    
    return cursor.lastrowid

def get_company_data(company_id):
    cursor = conn.cursor()
    
    query = """
    SELECT raw_text FROM company_data 
    WHERE company_id = %s
    ORDER BY id DESC LIMIT 1
    """
    
    cursor.execute(query, (company_id,))
    
    result = cursor.fetchone()
    
    if result:
        return result[0]
    return None

def analyze_data(data):
    problems = []
    insights = []

    data = data.lower()

    if "delay" in data or "slow" in data:
        problems.append("Operational inefficiency")
        insights.append("Processes are taking longer than expected")

    if "complaint" in data:
        problems.append("Customer dissatisfaction")
        insights.append("Customer experience is poor")

    if "manual" in data:
        problems.append("Lack of automation")
        insights.append("Manual processes reduce efficiency")

    return {
        "problems": problems,
        "insights": insights
    }

def generate_message(problem, recommendation):
    return f"""
Hi,

After analyzing your business data, we identified a key issue:

{problem}

Suggested improvement:
{recommendation}

Addressing this can significantly improve your business performance.

Looking forward to assisting you further.

Regards,  
 Team
"""