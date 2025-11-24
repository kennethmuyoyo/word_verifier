import csv
import os

file_path = 'word_list.csv'
temp_file = 'word_list_temp.csv'

with open(file_path, 'r') as f_in, open(temp_file, 'w') as f_out:
    reader = csv.DictReader(f_in)
    fieldnames = reader.fieldnames
    writer = csv.DictWriter(f_out, fieldnames=fieldnames)
    writer.writeheader()
    for row in reader:
        row['status'] = ''
        writer.writerow(row)

os.replace(temp_file, file_path)
print("CSV reset successfully.")
