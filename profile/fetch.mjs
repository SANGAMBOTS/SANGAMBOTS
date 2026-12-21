import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const token=process.env.GITHUB_TOKEN
if(!token){console.log('No GITHUB_TOKEN. Keeping existing data or labeled samples.');process.exit(0)}
const config=JSON.parse(readFileSync('profile/config.json','utf8'))
const login=config.username || process.env.GITHUB_REPOSITORY_OWNER
if(!login) throw Error('Set username in profile/config.json')
async function query(query,variables){
  const res=await fetch('https://api.github.com/graphql',{method:'POST',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({query,variables:{login,...variables}})})
  if(!res.ok) throw Error('GitHub HTTP '+res.status)
  const {data,errors}=await res.json()
  if(errors||!data?.user) throw Error(errors?.map(e=>e.message).join('; ')||'Unknown user')
  return data.user
}
const {followers,contributionsCollection:c}=await query(`query($login:String!){
  user(login:$login){followers{totalCount} contributionsCollection{
    totalCommitContributions totalPullRequestContributions totalIssueContributions
    contributionCalendar{totalContributions weeks{contributionDays{date contributionCount weekday}}}
  }}
}`)
const page='pageInfo{hasNextPage endCursor}'
const lang='edges{size node{name}} '+page
const languages={}
let stars=0,repos=0,after=null
do {
  const {repositories:r}=await query(`query($login:String!,$after:String){
    user(login:$login){repositories(first:40,after:$after,privacy:PUBLIC,ownerAffiliations:OWNER){
      ${page} nodes{name stargazerCount languages(first:50){${lang}}}
    }}
  }`,{after})
  for(const repo of r.nodes){
    repos++; stars+=repo.stargazerCount
    let batch=repo.languages
    while(batch){
      for(const {size,node} of batch.edges) languages[node.name]=(languages[node.name]||0)+size
      if(!batch.pageInfo.hasNextPage)break
      batch=(await query(`query($login:String!,$name:String!,$cursor:String!){
        user(login:$login){repository(name:$name){languages(first:100,after:$cursor){${lang}}}}
      }`,{name:repo.name,cursor:batch.pageInfo.endCursor})).repository.languages
    }
  }
  after=r.pageInfo.hasNextPage?r.pageInfo.endCursor:null
}while(after)
const data={login,followers:followers.totalCount,stars,repos,languages,
  commits:c.totalCommitContributions,prs:c.totalPullRequestContributions,issues:c.totalIssueContributions,
  total:c.contributionCalendar.totalContributions,days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays)}
mkdirSync('profile/data',{recursive:true})
writeFileSync('profile/data/github.json',JSON.stringify(data,null,2))
